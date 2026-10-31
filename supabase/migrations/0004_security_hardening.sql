-- MickaStore - Phase 1 : durcissement sécurité et credentials privés.
-- À appliquer après 0001_init.sql, 0002_seed.sql et 0003_payment_attempts.sql.

-- ---------------------------------------------------------------------------
-- Fonctions triggers : search_path verrouillé
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.email := old.email;
    new.provider := old.provider;
    new.balance_ar := old.balance_ar;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

create or replace function public.protect_account_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('mickastore.bypass_account_guard', true) = 'on' then
    return new;
  end if;

  if auth.uid() is not null and not public.is_admin() then
    new.seller_id := old.seller_id;
    new.status := old.status;
    new.reserved_by := old.reserved_by;
    new.reserved_until := old.reserved_until;
    new.awaiting_validation := old.awaiting_validation;
    new.published_at := old.published_at;
    new.sold_at := old.sold_at;
    new.rejection_reason := old.rejection_reason;

    if old.status in ('reserve', 'vendu') or old.awaiting_validation then
      new.title := old.title;
      new.description := old.description;
      new.game_type := old.game_type;
      new.price_ar := old.price_ar;
      new.seller_phone := old.seller_phone;
    end if;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Réservation et paiement : garde-fous métier
-- ---------------------------------------------------------------------------

create or replace function public.reserve_account(p_account_id text)
returns public.game_accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  account public.game_accounts;
begin
  if auth.uid() is null then
    raise exception 'Authentification requise';
  end if;

  select * into account
  from public.game_accounts
  where id = p_account_id
  for update;

  if not found then
    raise exception 'Compte introuvable';
  end if;

  if account.seller_id = auth.uid() then
    raise exception 'Vous ne pouvez pas réserver votre propre compte';
  end if;

  perform set_config('mickastore.bypass_account_guard', 'on', true);

  if account.status = 'en_ligne' then
    update public.game_accounts
    set status = 'reserve',
        reserved_by = auth.uid(),
        reserved_until = now() + interval '15 minutes',
        awaiting_validation = false,
        updated_at = now()
    where id = account.id
    returning * into account;
  elsif account.status = 'reserve'
        and account.reserved_by = auth.uid()
        and not account.awaiting_validation
        and (account.reserved_until is null or account.reserved_until > now()) then
    null;
  else
    raise exception 'Compte non disponible';
  end if;

  return account;
end;
$$;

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

  return tx;
end;
$$;

-- ---------------------------------------------------------------------------
-- Libération / expiration des réservations
-- ---------------------------------------------------------------------------

create or replace function public.release_account(p_account_id text)
returns public.game_accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  account public.game_accounts;
begin
  if auth.uid() is null then
    raise exception 'Authentification requise';
  end if;

  select * into account
  from public.game_accounts
  where id = p_account_id
  for update;

  if not found then
    raise exception 'Compte introuvable';
  end if;

  if account.status = 'reserve'
     and account.reserved_by = auth.uid()
     and not account.awaiting_validation then
    perform set_config('mickastore.bypass_account_guard', 'on', true);

    update public.game_accounts
    set status = 'en_ligne',
        reserved_by = null,
        reserved_until = null,
        updated_at = now()
    where id = account.id
    returning * into account;
  end if;

  return account;
end;
$$;

create or replace function public.expire_reservations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  expired_count integer;
begin
  perform set_config('mickastore.bypass_account_guard', 'on', true);

  with expired as (
    update public.game_accounts
    set status = 'en_ligne',
        reserved_by = null,
        reserved_until = null,
        updated_at = now()
    where status = 'reserve'
      and awaiting_validation = false
      and reserved_until is not null
      and reserved_until < now()
    returning 1
  )
  select count(*)::integer into expired_count from expired;
  return expired_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- Validation admin : vérifier les credentials avant libération
-- ---------------------------------------------------------------------------

create or replace function public.admin_validate_transaction(p_transaction_id text)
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

  if tx.account_id is not null then
    select * into account
    from public.game_accounts
    where id = tx.account_id
    for update;

    if not found then
      raise exception 'Compte introuvable';
    end if;

    if account.status <> 'reserve' or not account.awaiting_validation then
      raise exception 'Compte non éligible à la validation';
    end if;

    if not exists (
      select 1 from public.account_credentials where account_id = tx.account_id
    ) then
      raise exception 'Identifiants du compte manquants';
    end if;
  end if;

  update public.transactions
  set status = 'valide', validated_at = now(), updated_at = now()
  where id = tx.id
  returning * into tx;

  if tx.account_id is not null then
    perform set_config('mickastore.bypass_account_guard', 'on', true);

    update public.game_accounts
    set status = 'vendu',
        sold_at = now(),
        awaiting_validation = false,
        reserved_until = null,
        updated_at = now()
    where id = tx.account_id
    returning * into account;
  end if;

  insert into public.notifications (user_id, type, title, message, meta)
  values (
    tx.buyer_id,
    'payment_validated',
    'Accès disponibles !',
    'Paiement validé pour « ' || tx.account_title || ' ». Vos identifiants sont disponibles dans l''historique.',
    jsonb_build_object('transaction_id', tx.id, 'account_id', tx.account_id)
  );

  if tx.seller_id is not null then
    insert into public.notifications (user_id, type, title, message, meta)
    values (
      tx.seller_id,
      'account_sold',
      'Votre compte a été vendu',
      '« ' || tx.account_title || ' » a été vendu. Votre transfert Mobile Money est en cours.',
      jsonb_build_object('transaction_id', tx.id, 'account_id', tx.account_id)
    );

    if account.seller_phone <> '' then
      insert into public.sms_log (to_phone, message, kind, related_id)
      values (
        account.seller_phone,
        'MickaStore : Votre compte a été validé et vendu. Votre transfert Mobile Money est en cours.',
        'seller_sale',
        tx.id
      );
    end if;
  end if;

  insert into public.audit_log (action, actor_email, details)
  values (
    'payment_validated',
    (select email from public.profiles where id = auth.uid()),
    jsonb_build_object('transaction_id', tx.id, 'account_id', tx.account_id)
  );

  return tx;
end;
$$;

-- ---------------------------------------------------------------------------
-- Credentials : uniquement via RPC, jamais en lecture directe.
-- ---------------------------------------------------------------------------

drop policy if exists account_credentials_select on public.account_credentials;
drop policy if exists account_credentials_write on public.account_credentials;
drop policy if exists game_accounts_insert on public.game_accounts;
drop policy if exists account_proofs_write on public.account_proofs;

create or replace function public.create_account_listing(
  p_game_type text,
  p_title text,
  p_description text,
  p_price_ar integer,
  p_seller_phone text,
  p_login_method text,
  p_account_email text,
  p_account_password text,
  p_recovery_email text default '',
  p_backup_email text default '',
  p_proof_urls text[] default '{}'::text[]
)
returns public.game_accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  seller public.profiles;
  account public.game_accounts;
  v_phone text := regexp_replace(coalesce(p_seller_phone, ''), '\s', '', 'g');
  v_title text := btrim(coalesce(p_title, ''));
  v_description text := btrim(coalesce(p_description, ''));
  v_game_type text := btrim(coalesce(p_game_type, ''));
  v_email text := btrim(coalesce(p_account_email, ''));
  v_password text := coalesce(p_account_password, '');
  v_proof_count integer := coalesce(array_length(p_proof_urls, 1), 0);
  v_index integer;
begin
  if auth.uid() is null then
    raise exception 'Authentification requise';
  end if;

  if v_game_type = '' or not exists (
    select 1 from public.games
    where active = true
      and (lower(name) = lower(v_game_type) or lower(id) = lower(v_game_type))
  ) then
    raise exception 'Jeu invalide';
  end if;

  if char_length(v_title) < 4 or char_length(v_title) > 80 then
    raise exception 'Titre invalide';
  end if;

  if char_length(v_description) < 20 or char_length(v_description) > 1200 then
    raise exception 'Description invalide';
  end if;

  if p_price_ar is null or p_price_ar < 1000 then
    raise exception 'Prix invalide';
  end if;

  if v_phone !~ '^0(32|33|34|37|38)[0-9]{7}$' then
    raise exception 'Numéro Mobile Money vendeur invalide';
  end if;

  if v_email = '' or v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Email du compte invalide';
  end if;

  if char_length(v_password) < 4 or char_length(v_password) > 200 then
    raise exception 'Mot de passe du compte invalide';
  end if;

  if v_proof_count < 1 or v_proof_count > 50 then
    raise exception 'Ajoutez entre 1 et 50 preuves';
  end if;

  select * into seller from public.profiles where id = auth.uid();
  if not found then
    raise exception 'Profil introuvable';
  end if;

  insert into public.game_accounts (
    id, seller_id, seller_name, seller_phone, game_type, title,
    description, price_ar, status
  )
  values (
    'ACC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
    auth.uid(),
    coalesce(nullif(btrim(seller.name), ''), split_part(seller.email, '@', 1)),
    v_phone,
    v_game_type,
    v_title,
    v_description,
    p_price_ar,
    'en_attente'
  )
  returning * into account;

  insert into public.account_credentials (
    account_id, login_method, account_email, account_password,
    recovery_email, backup_email
  )
  values (
    account.id,
    btrim(coalesce(p_login_method, '')),
    v_email,
    v_password,
    btrim(coalesce(p_recovery_email, '')),
    btrim(coalesce(p_backup_email, ''))
  );

  for v_index in 1..v_proof_count loop
    if btrim(coalesce(p_proof_urls[v_index], '')) <> '' then
      insert into public.account_proofs (account_id, image_url, sort_order)
      values (account.id, p_proof_urls[v_index], v_index - 1);
    end if;
  end loop;

  insert into public.notifications (user_id, type, title, message, meta)
  values (
    auth.uid(),
    'listing_submitted',
    'Annonce envoyée',
    '« ' || v_title || ' » est en attente de modération.',
    jsonb_build_object('account_id', account.id)
  );

  return account;
end;
$$;

create or replace function public.save_account_credentials(
  p_account_id text,
  p_login_method text,
  p_account_email text,
  p_account_password text,
  p_recovery_email text default '',
  p_backup_email text default ''
)
returns public.account_credentials
language plpgsql
security definer
set search_path = public
as $$
declare
  account public.game_accounts;
  credentials public.account_credentials;
  v_email text := btrim(coalesce(p_account_email, ''));
begin
  if auth.uid() is null then
    raise exception 'Authentification requise';
  end if;

  select * into account
  from public.game_accounts
  where id = p_account_id
  for update;

  if not found then
    raise exception 'Compte introuvable';
  end if;

  if account.seller_id <> auth.uid() then
    raise exception 'Accès refusé';
  end if;

  if account.status not in ('en_attente', 'rejete') then
    raise exception 'Les identifiants ne sont plus modifiables';
  end if;

  if v_email = '' or v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Email du compte invalide';
  end if;

  if char_length(coalesce(p_account_password, '')) < 4 then
    raise exception 'Mot de passe du compte invalide';
  end if;

  insert into public.account_credentials (
    account_id, login_method, account_email, account_password,
    recovery_email, backup_email, updated_at
  )
  values (
    account.id,
    btrim(coalesce(p_login_method, '')),
    v_email,
    p_account_password,
    btrim(coalesce(p_recovery_email, '')),
    btrim(coalesce(p_backup_email, '')),
    now()
  )
  on conflict (account_id) do update
  set login_method = excluded.login_method,
      account_email = excluded.account_email,
      account_password = excluded.account_password,
      recovery_email = excluded.recovery_email,
      backup_email = excluded.backup_email,
      updated_at = now()
  returning * into credentials;

  return credentials;
end;
$$;

create or replace function public.get_account_credentials(p_account_id text)
returns public.account_credentials
language plpgsql
security definer
set search_path = public
as $$
declare
  credentials public.account_credentials;
begin
  if auth.uid() is null then
    raise exception 'Authentification requise';
  end if;

  if not public.is_admin()
     and not exists (
       select 1 from public.game_accounts a
       where a.id = p_account_id and a.seller_id = auth.uid()
     )
     and not exists (
       select 1 from public.transactions t
       where t.account_id = p_account_id
         and t.buyer_id = auth.uid()
         and t.status = 'valide'
     ) then
    raise exception 'Accès refusé';
  end if;

  select * into credentials
  from public.account_credentials
  where account_id = p_account_id;

  return credentials;
end;
$$;

-- ---------------------------------------------------------------------------
-- Modération admin : RPC serveur, audit et notification inclus.
-- ---------------------------------------------------------------------------

create or replace function public.admin_publish_account(p_account_id text)
returns public.game_accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  account public.game_accounts;
begin
  if not public.is_admin() then
    raise exception 'Accès refusé';
  end if;

  select * into account
  from public.game_accounts
  where id = p_account_id
  for update;

  if not found then
    raise exception 'Annonce introuvable';
  end if;

  if account.status <> 'en_attente' then
    raise exception 'Annonce déjà traitée';
  end if;

  if not exists (
    select 1 from public.account_credentials where account_id = account.id
  ) then
    raise exception 'Identifiants du compte manquants';
  end if;

  perform set_config('mickastore.bypass_account_guard', 'on', true);

  update public.game_accounts
  set status = 'en_ligne',
      rejection_reason = null,
      published_at = now(),
      updated_at = now()
  where id = account.id
  returning * into account;

  insert into public.notifications (user_id, type, title, message, meta)
  values (
    account.seller_id,
    'account_published',
    'Annonce en ligne',
    '« ' || account.title || ' » est maintenant visible dans la boutique.',
    jsonb_build_object('account_id', account.id)
  );

  insert into public.audit_log (action, actor_email, details)
  values (
    'account_published',
    (select email from public.profiles where id = auth.uid()),
    jsonb_build_object('account_id', account.id)
  );

  return account;
end;
$$;

create or replace function public.admin_reject_account(
  p_account_id text,
  p_reason text default ''
)
returns public.game_accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  account public.game_accounts;
  v_reason text := btrim(coalesce(p_reason, ''));
begin
  if not public.is_admin() then
    raise exception 'Accès refusé';
  end if;

  select * into account
  from public.game_accounts
  where id = p_account_id
  for update;

  if not found then
    raise exception 'Annonce introuvable';
  end if;

  if account.status <> 'en_attente' then
    raise exception 'Annonce déjà traitée';
  end if;

  perform set_config('mickastore.bypass_account_guard', 'on', true);

  update public.game_accounts
  set status = 'rejete',
      rejection_reason = v_reason,
      updated_at = now()
  where id = account.id
  returning * into account;

  insert into public.notifications (user_id, type, title, message, meta)
  values (
    account.seller_id,
    'account_rejected',
    'Annonce refusée',
    '« ' || account.title || ' » n''a pas été publiée'
      || case when v_reason <> '' then ' : ' || v_reason else '' end || '.',
    jsonb_build_object('account_id', account.id)
  );

  insert into public.audit_log (action, actor_email, details)
  values (
    'account_refused',
    (select email from public.profiles where id = auth.uid()),
    jsonb_build_object('account_id', account.id, 'reason', v_reason)
  );

  return account;
end;
$$;

-- ---------------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------------

revoke all on function public.expire_reservations() from public, anon;
grant execute on function public.expire_reservations() to authenticated;

revoke all on function public.create_account_listing(
  text, text, text, integer, text, text, text, text, text, text, text[]
) from public, anon, authenticated;
grant execute on function public.create_account_listing(
  text, text, text, integer, text, text, text, text, text, text, text[]
) to authenticated;

revoke all on function public.save_account_credentials(
  text, text, text, text, text, text
) from public, anon, authenticated;
grant execute on function public.save_account_credentials(
  text, text, text, text, text, text
) to authenticated;

revoke all on function public.get_account_credentials(text) from public, anon, authenticated;
grant execute on function public.get_account_credentials(text) to authenticated;

revoke all on function public.admin_publish_account(text) from public, anon, authenticated;
grant execute on function public.admin_publish_account(text) to authenticated;

revoke all on function public.admin_reject_account(text, text) from public, anon, authenticated;
grant execute on function public.admin_reject_account(text, text) to authenticated;
