-- MickaStore - paiements : statuts, traçabilité et garde-fous.
-- À appliquer après 0001_init.sql (et 0002_seed.sql).
--
-- Cette migration ne branche aucune page : elle prépare les Edge Functions
-- payment-create / payment-webhook / payment-simulate.

-- ---------------------------------------------------------------------------
-- payment_intents : colonnes de traçabilité
-- ---------------------------------------------------------------------------

alter table public.payment_intents
  add column if not exists operator text not null default '',
  add column if not exists customer_phone text not null default '',
  add column if not exists environment text not null default 'production',
  add column if not exists created_by uuid references public.profiles (id) on delete set null,
  add column if not exists failure_reason text,
  add column if not exists submitted_at timestamptz,
  add column if not exists approved_at timestamptz,
  add column if not exists rejected_at timestamptz,
  add column if not exists failed_at timestamptz;

alter table public.payment_intents
  drop constraint if exists payment_intents_provider_check;

alter table public.payment_intents
  add constraint payment_intents_provider_check
  check (provider in ('mock', 'mvola', 'orange', 'airtel'));

alter table public.payment_intents
  drop constraint if exists payment_intents_environment_check;

alter table public.payment_intents
  add constraint payment_intents_environment_check
  check (environment in ('sandbox', 'production'));

-- Les anciens statuts sont convertis avant l'ajout de la nouvelle contrainte.
alter table public.payment_intents
  drop constraint if exists payment_intents_status_check;

update public.payment_intents
set status = case status
  when 'processing' then 'submitted'
  when 'succeeded' then 'approved'
  when 'cancelled' then 'rejected'
  when 'expired' then 'failed'
  else status
end
where status in ('processing', 'succeeded', 'cancelled', 'expired');

alter table public.payment_intents
  add constraint payment_intents_status_check
  check (status in ('pending', 'submitted', 'approved', 'rejected', 'failed'));

alter table public.payment_intents
  drop constraint if exists payment_intents_idempotency_key_check;

alter table public.payment_intents
  add constraint payment_intents_idempotency_key_check
  check (idempotency_key is null or char_length(idempotency_key) between 8 and 128);

-- Référence fournisseur unique sans tenir compte de la casse.
drop index if exists public.payment_intents_provider_ref_unique;
create unique index if not exists payment_intents_provider_ref_unique
  on public.payment_intents (provider, lower(provider_ref))
  where provider_ref is not null;

create index if not exists payment_intents_status_idx
  on public.payment_intents (status, created_at desc);

create index if not exists payment_intents_created_by_idx
  on public.payment_intents (created_by, created_at desc);

-- Empêche de déclarer deux fois la même référence SMS pour un opérateur.
create unique index if not exists transactions_payment_reference_unique
  on public.transactions (lower(btrim(payment_operator)), lower(btrim(sms_reference)))
  where btrim(sms_reference) <> '';

-- ---------------------------------------------------------------------------
-- Création d'une tentative de paiement
-- Réservée au service_role : le frontend passe par l'Edge Function.
-- ---------------------------------------------------------------------------

create or replace function public.create_payment_intent(
  p_user_id uuid,
  p_provider text,
  p_operator text,
  p_customer_phone text,
  p_amount_ar integer,
  p_currency text,
  p_transaction_ids text[],
  p_idempotency_key text,
  p_provider_ref text,
  p_environment text,
  p_raw_payload jsonb default '{}'::jsonb
)
returns public.payment_intents
language plpgsql
security definer
set search_path = public
as $$
declare
  existing public.payment_intents;
  v_intent public.payment_intents;
  v_tx_id text;
  v_tx_count integer;
  v_total integer;
  v_distinct_count integer;
  v_key text := btrim(coalesce(p_idempotency_key, ''));
  v_ref text := nullif(btrim(coalesce(p_provider_ref, '')), '');
  v_tx_ids text[];
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Accès refusé';
  end if;

  if p_provider not in ('mock', 'mvola', 'orange', 'airtel') then
    raise exception 'Fournisseur de paiement invalide';
  end if;

  if p_environment not in ('sandbox', 'production') then
    raise exception 'Environnement de paiement invalide';
  end if;

  if p_provider = 'mock' and p_environment <> 'sandbox' then
    raise exception 'Paiement simulé interdit en production';
  end if;

  if v_key = '' or char_length(v_key) < 8 or char_length(v_key) > 128 then
    raise exception 'Clé d''idempotence invalide';
  end if;

  if p_amount_ar is null or p_amount_ar <= 0 then
    raise exception 'Montant de paiement invalide';
  end if;

  if p_currency is null or p_currency !~ '^[A-Z]{3}$' then
    raise exception 'Devise invalide';
  end if;

  if p_transaction_ids is null or cardinality(p_transaction_ids) = 0 then
    raise exception 'Aucune transaction à payer';
  end if;

  select count(distinct tx_id) into v_distinct_count
  from unnest(p_transaction_ids) as tx_id;

  if v_distinct_count <> cardinality(p_transaction_ids) then
    raise exception 'Transactions en double dans la demande de paiement';
  end if;

  if v_ref is not null and (char_length(v_ref) < 4 or char_length(v_ref) > 120) then
    raise exception 'Référence de paiement invalide';
  end if;

  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'Utilisateur introuvable';
  end if;

  -- Une clé d'idempotence identique renvoie la tentative existante.
  select * into existing
  from public.payment_intents
  where idempotency_key = v_key
  for update;

  if found then
    if existing.created_by is distinct from p_user_id
       or existing.provider <> p_provider
       or existing.amount_ar <> p_amount_ar
       or not (existing.transaction_ids @> p_transaction_ids)
       or not (existing.transaction_ids <@ p_transaction_ids) then
      raise exception 'Clé d''idempotence déjà utilisée pour un autre paiement';
    end if;
    return existing;
  end if;

  -- Sérialise les paiements concurrents qui partagent une transaction.
  for v_tx_id in select tx_id from unnest(p_transaction_ids) as tx_id order by tx_id loop
    perform pg_advisory_xact_lock(hashtextextended(v_tx_id, 0));
  end loop;

  select count(*), coalesce(sum(price_ar), 0)
  into v_tx_count, v_total
  from public.transactions
  where id = any(p_transaction_ids)
    and buyer_id = p_user_id
    and status = 'en_attente';

  if v_tx_count <> cardinality(p_transaction_ids) then
    raise exception 'Transactions introuvables ou non éligibles au paiement';
  end if;

  if v_total <> p_amount_ar then
    raise exception 'Montant incohérent avec les transactions';
  end if;

  if v_ref is not null and exists (
    select 1 from public.payment_intents
    where provider = p_provider
      and lower(provider_ref) = lower(v_ref)
  ) then
    raise exception 'Référence de paiement déjà utilisée';
  end if;

  if exists (
    select 1 from public.payment_intents
    where transaction_ids && p_transaction_ids
      and status in ('pending', 'submitted', 'approved')
  ) then
    raise exception 'Un paiement est déjà en cours pour ces transactions';
  end if;

  v_tx_ids := array(select tx_id from unnest(p_transaction_ids) as tx_id order by tx_id);

  insert into public.payment_intents (
    transaction_ids,
    provider,
    provider_ref,
    amount_ar,
    currency,
    status,
    idempotency_key,
    raw_payload,
    operator,
    customer_phone,
    environment,
    created_by
  )
  values (
    v_tx_ids,
    p_provider,
    v_ref,
    p_amount_ar,
    p_currency,
    'pending',
    v_key,
    coalesce(p_raw_payload, '{}'::jsonb),
    btrim(coalesce(p_operator, '')),
    btrim(coalesce(p_customer_phone, '')),
    p_environment,
    p_user_id
  )
  returning * into v_intent;

  return v_intent;
end;
$$;

-- ---------------------------------------------------------------------------
-- Transitions de statut (webhook ou simulateur sandbox)
-- ---------------------------------------------------------------------------

create or replace function public.update_payment_intent_status(
  p_intent_id uuid,
  p_status text,
  p_provider_ref text default null,
  p_reason text default null,
  p_raw_payload jsonb default '{}'::jsonb
)
returns public.payment_intents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_intent public.payment_intents;
  v_ref text := nullif(btrim(coalesce(p_provider_ref, '')), '');
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Accès refusé';
  end if;

  if p_status not in ('pending', 'submitted', 'approved', 'rejected', 'failed') then
    raise exception 'Statut de paiement invalide';
  end if;

  select * into v_intent
  from public.payment_intents
  where id = p_intent_id
  for update;

  if not found then
    raise exception 'Tentative de paiement introuvable';
  end if;

  if v_intent.provider = 'mock' and v_intent.environment <> 'sandbox' then
    raise exception 'Paiement simulé interdit en production';
  end if;

  -- Idempotence : réappliquer le même statut ne change rien.
  if v_intent.status = p_status then
    return v_intent;
  end if;

  if not (
    (v_intent.status = 'pending' and p_status in ('submitted', 'rejected', 'failed'))
    or (v_intent.status = 'submitted' and p_status in ('approved', 'rejected', 'failed'))
  ) then
    raise exception 'Transition de paiement invalide : % -> %', v_intent.status, p_status;
  end if;

  if v_ref is not null then
    if char_length(v_ref) < 4 or char_length(v_ref) > 120 then
      raise exception 'Référence de paiement invalide';
    end if;

    if exists (
      select 1 from public.payment_intents
      where id <> v_intent.id
        and provider = v_intent.provider
        and lower(provider_ref) = lower(v_ref)
    ) then
      raise exception 'Référence de paiement déjà utilisée';
    end if;

    v_intent.provider_ref := v_ref;
  end if;

  v_intent.status := p_status;
  v_intent.raw_payload := coalesce(v_intent.raw_payload, '{}'::jsonb)
    || coalesce(p_raw_payload, '{}'::jsonb);

  if p_status = 'submitted' then
    v_intent.submitted_at := now();
  elsif p_status = 'approved' then
    v_intent.approved_at := now();
    v_intent.failure_reason := null;
  elsif p_status = 'rejected' then
    v_intent.rejected_at := now();
    v_intent.failure_reason := nullif(btrim(coalesce(p_reason, '')), '');
  elsif p_status = 'failed' then
    v_intent.failed_at := now();
    v_intent.failure_reason := nullif(btrim(coalesce(p_reason, '')), '');
  end if;

  update public.payment_intents
  set provider_ref = v_intent.provider_ref,
      status = v_intent.status,
      raw_payload = v_intent.raw_payload,
      failure_reason = v_intent.failure_reason,
      submitted_at = v_intent.submitted_at,
      approved_at = v_intent.approved_at,
      rejected_at = v_intent.rejected_at,
      failed_at = v_intent.failed_at,
      updated_at = now()
  where id = v_intent.id
  returning * into v_intent;

  return v_intent;
end;
$$;

-- ---------------------------------------------------------------------------
-- Permissions : ces RPC ne sont appelables qu'avec la clé service_role.
-- ---------------------------------------------------------------------------

revoke all on function public.create_payment_intent(
  uuid, text, text, text, integer, text, text[], text, text, text, jsonb
) from public, anon, authenticated;

revoke all on function public.update_payment_intent_status(
  uuid, text, text, text, jsonb
) from public, anon, authenticated;

grant execute on function public.create_payment_intent(
  uuid, text, text, text, integer, text, text[], text, text, text, jsonb
) to service_role;

grant execute on function public.update_payment_intent_status(
  uuid, text, text, text, jsonb
) to service_role;
