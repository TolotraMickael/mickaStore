create or replace function public.submit_account_payment(
  p_account_id text,
  p_payment_operator text,
  p_buyer_phone text,
  p_sms_reference text,
  p_screenshot_url text default ''
)
returns public.transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  account public.game_accounts;
  buyer public.profiles;
  tx public.transactions;
  v_phone text := regexp_replace(coalesce(p_buyer_phone, ''), '\s', '', 'g');
  v_reference text := btrim(coalesce(p_sms_reference, ''));
  v_operator text := btrim(coalesce(p_payment_operator, ''));
begin
  if auth.uid() is null then
    raise exception 'Authentification requise';
  end if;

  if v_operator not in ('Yas', 'Airtel', 'Orange') then
    raise exception 'Opérateur de paiement invalide';
  end if;

  if v_phone !~ '^0(32|33|34|37|38)[0-9]{7}$' then
    raise exception 'Numéro Mobile Money invalide';
  end if;

  if char_length(v_reference) < 4 or char_length(v_reference) > 120 then
    raise exception 'Référence SMS invalide';
  end if;

  select * into account
  from public.game_accounts
  where id = p_account_id
  for update;

  if not found then
    raise exception 'Compte introuvable';
  end if;

  if account.seller_id = auth.uid() then
    raise exception 'Vous ne pouvez pas acheter votre propre compte';
  end if;

  if account.status <> 'reserve'
     or account.reserved_by is distinct from auth.uid() then
    raise exception 'Compte non réservé par cet utilisateur';
  end if;

  if account.awaiting_validation then
    raise exception 'Un paiement est déjà en attente pour ce compte';
  end if;

  if account.reserved_until is null or account.reserved_until <= now() then
    raise exception 'Réservation expirée';
  end if;

  if exists (
    select 1 from public.transactions t
    where lower(btrim(t.payment_operator)) = lower(v_operator)
      and lower(btrim(t.sms_reference)) = lower(v_reference)
  ) then
    raise exception 'Cette référence SMS a déjà été utilisée pour cet opérateur';
  end if;

  select * into buyer from public.profiles where id = auth.uid();

  insert into public.transactions (
    id, group_id, buyer_id, buyer_name, account_id, seller_id,
    account_title, price_ar, payment_operator, buyer_phone,
    sms_reference, screenshot_url, status
  )
  values (
    'TRX-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
    'GRP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
    auth.uid(),
    coalesce(buyer.name, ''),
    account.id,
    account.seller_id,
    account.title,
    account.price_ar,
    v_operator,
    v_phone,
    v_reference,
    coalesce(p_screenshot_url, ''),
    'en_attente'
  )
  returning * into tx;

  perform set_config('mickastore.bypass_account_guard', 'on', true);

  update public.game_accounts
  set awaiting_validation = true,
      reserved_until = null,
      updated_at = now()
  where id = account.id;

  insert into public.notifications (user_id, type, title, message, meta)
  select
    p.id,
    'payment_pending',
    'Nouvelle transaction en attente',
    'Compte ' || coalesce(account.game_type, 'Compte') || ' — Réf : ' || v_reference || '.',
    jsonb_build_object('transaction_id', tx.id, 'account_id', account.id)
  from public.profiles p
  where p.role = 'admin';

  insert into public.notifications (user_id, type, title, message, meta)
  values (
    auth.uid(),
    'payment_pending',
    'Paiement en cours de vérification',
    'Votre déclaration pour « ' || coalesce(account.title, 'votre compte') || ' » a bien été reçue. Référence : ' || v_reference || '.',
    jsonb_build_object('transaction_id', tx.id)
  );

  insert into public.sms_log (to_phone, message, kind, related_id)
  values (
    '034 80 970 30',
    'MickaStore : Nouvelle transaction en attente pour le compte '
      || coalesce(account.game_type, 'Compte') || '. Réf : ' || v_reference || '.',
    'admin_transaction',
    tx.id
  );

  return tx;
end;
$$;

create or replace function public.admin_reject_transaction(
  p_transaction_id text,
  p_reason text default ''
)
returns public.transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  tx public.transactions;
  account public.game_accounts;
begin
  if not public.is_admin() then
    raise exception 'Accès refusé';
  end if;

  select * into tx
  from public.transactions
  where id = p_transaction_id
  for update;

  if not found or tx.status <> 'en_attente' then
    raise exception 'Transaction introuvable ou déjà traitée';
  end if;

  update public.transactions
  set status = 'rejete',
      rejected_at = now(),
      rejection_reason = coalesce(p_reason, ''),
      updated_at = now()
  where id = tx.id
  returning * into tx;

  if tx.account_id is not null then
    select * into account
    from public.game_accounts
    where id = tx.account_id
    for update;

    if found then
      perform set_config('mickastore.bypass_account_guard', 'on', true);

      update public.game_accounts
      set status = 'en_ligne',
          reserved_by = null,
          reserved_until = null,
          awaiting_validation = false,
          updated_at = now()
      where id = account.id
        and status = 'reserve'
        and awaiting_validation = true;
    end if;
  end if;

  insert into public.notifications (user_id, type, title, message, meta)
  values (
    tx.buyer_id,
    'payment_rejected',
    'Paiement rejeté',
    'Votre paiement pour « ' || tx.account_title || ' » a été rejeté'
      || case when coalesce(p_reason, '') <> '' then ' : ' || p_reason else '' end
      || '. Contactez le support.',
    jsonb_build_object('transaction_id', tx.id)
  );

  insert into public.sms_log (to_phone, message, kind, related_id)
  select
    tx.buyer_phone,
    'MickaStore : Référence de paiement invalide. Votre commande a été rejetée. Contactez le support.',
    'buyer_rejection',
    tx.id
  where coalesce(tx.buyer_phone, '') <> '';

  insert into public.audit_log (action, actor_email, details)
  values (
    'payment_rejected',
    (select email from public.profiles where id = auth.uid()),
    jsonb_build_object('transaction_id', tx.id, 'account_id', tx.account_id, 'reason', coalesce(p_reason, ''))
  );

  return tx;
end;
$$;

create or replace function public.admin_log_secret_reveal(p_account_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Accès refusé';
  end if;

  if not exists (select 1 from public.game_accounts where id = p_account_id) then
    raise exception 'Compte introuvable';
  end if;

  insert into public.audit_log (action, actor_email, details)
  values (
    'account_secrets_revealed',
    (select email from public.profiles where id = auth.uid()),
    jsonb_build_object('account_id', p_account_id)
  );
end;
$$;

revoke all on function public.admin_log_secret_reveal(text) from public, anon, authenticated;
grant execute on function public.admin_log_secret_reveal(text) to authenticated;
