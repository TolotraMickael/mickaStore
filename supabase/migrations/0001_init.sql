-- MickaStore - schéma initial Supabase
-- À exécuter dans le SQL Editor d'un projet Supabase (ou via `supabase db push`).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  role text not null default 'client' check (role in ('client', 'seller', 'admin')),
  provider text not null default 'local' check (provider in ('local', 'google')),
  balance_ar integer not null default 0 check (balance_ar >= 0),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_email_unique
  on public.profiles (lower(email))
  where email <> '';

create table if not exists public.games (
  id text primary key,
  name text not null,
  image text,
  cover_image text,
  currency text not null default '',
  type text not null default 'mobile',
  description text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  game_id text not null references public.games (id) on delete cascade,
  amount text not null,
  price_ar integer not null check (price_ar >= 0),
  badge text,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.player_profiles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  game_id text not null references public.games (id) on delete cascade,
  uid text not null default '',
  nickname text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

create table if not exists public.game_accounts (
  id text primary key,
  seller_id uuid not null references public.profiles (id) on delete restrict,
  seller_name text not null default '',
  seller_phone text not null default '',
  game_type text not null,
  title text not null,
  description text not null default '',
  price_ar integer not null check (price_ar >= 0),
  status text not null default 'en_attente'
    check (status in ('en_attente', 'en_ligne', 'reserve', 'vendu', 'rejete')),
  rejection_reason text,
  reserved_by uuid references public.profiles (id) on delete set null,
  reserved_until timestamptz,
  awaiting_validation boolean not null default false,
  published_at timestamptz,
  sold_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists game_accounts_status_idx on public.game_accounts (status);
create index if not exists game_accounts_seller_idx on public.game_accounts (seller_id);

-- Les identifiants sont isolés des annonces publiques.
create table if not exists public.account_credentials (
  account_id text primary key references public.game_accounts (id) on delete cascade,
  login_method text not null default '',
  account_email text not null default '',
  account_password text not null default '',
  recovery_email text not null default '',
  backup_email text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.account_proofs (
  id uuid primary key default gen_random_uuid(),
  account_id text not null references public.game_accounts (id) on delete cascade,
  image_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists account_proofs_account_idx on public.account_proofs (account_id);

create table if not exists public.orders (
  id text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  game_id text not null,
  product_id text not null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  total_ar integer not null check (total_ar >= 0),
  uid text not null default '',
  status text not null default 'en_attente',
  created_at timestamptz not null default now()
);

create index if not exists orders_user_idx on public.orders (user_id, created_at desc);

create table if not exists public.transactions (
  id text primary key,
  group_id text not null,
  buyer_id uuid not null references public.profiles (id) on delete restrict,
  buyer_name text not null default '',
  account_id text references public.game_accounts (id) on delete set null,
  seller_id uuid references public.profiles (id) on delete set null,
  account_title text not null default '',
  price_ar integer not null check (price_ar >= 0),
  payment_operator text not null,
  buyer_phone text not null,
  sms_reference text not null,
  screenshot_url text,
  status text not null default 'en_attente'
    check (status in ('en_attente', 'valide', 'rejete')),
  rejection_reason text,
  validated_at timestamptz,
  rejected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists transactions_buyer_idx on public.transactions (buyer_id, created_at desc);
create index if not exists transactions_seller_idx on public.transactions (seller_id, created_at desc);
create index if not exists transactions_status_idx on public.transactions (status);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  meta jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

create table if not exists public.sms_log (
  id uuid primary key default gen_random_uuid(),
  to_phone text not null,
  message text not null,
  kind text not null default 'info',
  related_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  actor_email text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.payment_intents (
  id uuid primary key default gen_random_uuid(),
  transaction_ids text[] not null default '{}',
  provider text not null check (provider in ('mock', 'mvola', 'orange')),
  provider_ref text,
  amount_ar integer not null check (amount_ar >= 0),
  currency text not null default 'MGA',
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'succeeded', 'failed', 'cancelled', 'expired')),
  idempotency_key text unique,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payment_intents_transactions_idx on public.payment_intents using gin (transaction_ids);
create unique index if not exists payment_intents_provider_ref_unique
  on public.payment_intents (provider, provider_ref)
  where provider_ref is not null;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, provider, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(coalesce(new.email, ''), '@', 1),
      'Utilisateur'
    ),
    coalesce(lower(new.email), ''),
    case
      when new.raw_app_meta_data ->> 'provider' = 'google' then 'google'
      else 'local'
    end,
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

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
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_fields on public.profiles;
create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

create or replace function public.protect_account_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.status := old.status;
    new.reserved_by := old.reserved_by;
    new.reserved_until := old.reserved_until;
    new.awaiting_validation := old.awaiting_validation;
    new.published_at := old.published_at;
    new.sold_at := old.sold_at;
    new.rejection_reason := old.rejection_reason;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_account_fields on public.game_accounts;
create trigger protect_account_fields
  before update on public.game_accounts
  for each row execute function public.protect_account_fields();

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists game_accounts_updated_at on public.game_accounts;
create trigger game_accounts_updated_at
  before update on public.game_accounts
  for each row execute function public.set_updated_at();

drop trigger if exists transactions_updated_at on public.transactions;
create trigger transactions_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

drop trigger if exists payment_intents_updated_at on public.payment_intents;
create trigger payment_intents_updated_at
  before update on public.payment_intents
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RPC métier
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
    -- Réservation déjà active pour cet utilisateur.
    null;
  else
    raise exception 'Compte non disponible';
  end if;

  return account;
end;
$$;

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

  if account.status <> 'reserve'
     or account.reserved_by is distinct from auth.uid() then
    raise exception 'Compte non réservé par cet utilisateur';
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
    p_payment_operator,
    p_buyer_phone,
    p_sms_reference,
    coalesce(p_screenshot_url, ''),
    'en_attente'
  )
  returning * into tx;

  update public.game_accounts
  set awaiting_validation = true,
      reserved_until = null,
      updated_at = now()
  where id = account.id;

  return tx;
end;
$$;

create or replace function public.purchase_topup(
  p_product_id text,
  p_quantity integer,
  p_uid text
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  product public.products;
  buyer public.profiles;
  order_row public.orders;
  total integer;
begin
  if auth.uid() is null then
    raise exception 'Authentification requise';
  end if;

  if p_quantity is null or p_quantity < 1 then
    raise exception 'Quantité invalide';
  end if;

  select * into product
  from public.products
  where id = p_product_id and active = true;

  if not found then
    raise exception 'Produit introuvable';
  end if;

  select * into buyer
  from public.profiles
  where id = auth.uid()
  for update;

  total := product.price_ar * p_quantity;

  if buyer.balance_ar < total then
    raise exception 'Solde insuffisant';
  end if;

  update public.profiles
  set balance_ar = balance_ar - total,
      updated_at = now()
  where id = auth.uid();

  insert into public.orders (
    id, user_id, game_id, product_id, product_name, quantity, total_ar, uid, status
  )
  values (
    'ORD-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
    auth.uid(),
    product.game_id,
    product.id,
    product.amount,
    p_quantity,
    total,
    coalesce(p_uid, ''),
    'paye'
  )
  returning * into order_row;

  return order_row;
end;
$$;

create or replace function public.mark_notification_read(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.notifications
  set read_at = now()
  where id = p_id and user_id = auth.uid();
end;
$$;

create or replace function public.mark_all_notifications_read()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.notifications
  set read_at = now()
  where user_id = auth.uid() and read_at is null;
end;
$$;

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

  update public.transactions
  set status = 'valide', validated_at = now(), updated_at = now()
  where id = tx.id
  returning * into tx;

  if tx.account_id is not null then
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
    update public.game_accounts
    set status = 'en_ligne',
        reserved_by = null,
        reserved_until = null,
        awaiting_validation = false,
        updated_at = now()
    where id = tx.account_id
      and status = 'reserve'
      and awaiting_validation = true;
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

  insert into public.audit_log (action, actor_email, details)
  values (
    'payment_rejected',
    (select email from public.profiles where id = auth.uid()),
    jsonb_build_object('transaction_id', tx.id, 'account_id', tx.account_id, 'reason', coalesce(p_reason, ''))
  );

  return tx;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.products enable row level security;
alter table public.player_profiles enable row level security;
alter table public.game_accounts enable row level security;
alter table public.account_credentials enable row level security;
alter table public.account_proofs enable row level security;
alter table public.orders enable row level security;
alter table public.transactions enable row level security;
alter table public.notifications enable row level security;
alter table public.sms_log enable row level security;
alter table public.audit_log enable row level security;
alter table public.payment_intents enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_insert on public.profiles;

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists games_select on public.games;
create policy games_select on public.games
  for select using (active = true or public.is_admin());

drop policy if exists games_admin_write on public.games;
create policy games_admin_write on public.games
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists products_select on public.products;
create policy products_select on public.products
  for select using (active = true or public.is_admin());

drop policy if exists products_admin_write on public.products;
create policy products_admin_write on public.products
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists player_profiles_select on public.player_profiles;
create policy player_profiles_select on public.player_profiles
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists player_profiles_write on public.player_profiles;
create policy player_profiles_write on public.player_profiles
  for all using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists game_accounts_select on public.game_accounts;
create policy game_accounts_select on public.game_accounts
  for select using (
    status = 'en_ligne'
    or seller_id = auth.uid()
    or reserved_by = auth.uid()
    or public.is_admin()
  );

drop policy if exists game_accounts_insert on public.game_accounts;
create policy game_accounts_insert on public.game_accounts
  for insert with check (
    seller_id = auth.uid()
    and status = 'en_attente'
  );

drop policy if exists game_accounts_update on public.game_accounts;
create policy game_accounts_update on public.game_accounts
  for update using (seller_id = auth.uid() or public.is_admin())
  with check (seller_id = auth.uid() or public.is_admin());

drop policy if exists game_accounts_delete on public.game_accounts;
create policy game_accounts_delete on public.game_accounts
  for delete using (
    public.is_admin()
    or (seller_id = auth.uid() and status in ('en_attente', 'rejete'))
  );

drop policy if exists account_credentials_select on public.account_credentials;
create policy account_credentials_select on public.account_credentials
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.game_accounts a
      where a.id = account_id and a.seller_id = auth.uid()
    )
    or exists (
      select 1 from public.transactions t
      where t.account_id = account_id
        and t.buyer_id = auth.uid()
        and t.status = 'valide'
    )
  );

drop policy if exists account_credentials_write on public.account_credentials;
create policy account_credentials_write on public.account_credentials
  for all using (
    public.is_admin()
    or exists (
      select 1 from public.game_accounts a
      where a.id = account_id and a.seller_id = auth.uid()
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.game_accounts a
      where a.id = account_id and a.seller_id = auth.uid()
    )
  );

drop policy if exists account_proofs_select on public.account_proofs;
create policy account_proofs_select on public.account_proofs
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.game_accounts a
      where a.id = account_id
        and (a.status in ('en_ligne', 'reserve', 'vendu') or a.seller_id = auth.uid())
    )
  );

drop policy if exists account_proofs_write on public.account_proofs;
create policy account_proofs_write on public.account_proofs
  for all using (
    public.is_admin()
    or exists (
      select 1 from public.game_accounts a
      where a.id = account_id and a.seller_id = auth.uid()
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.game_accounts a
      where a.id = account_id and a.seller_id = auth.uid()
    )
  );

drop policy if exists orders_select on public.orders;
create policy orders_select on public.orders
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists transactions_select on public.transactions;
create policy transactions_select on public.transactions
  for select using (
    buyer_id = auth.uid()
    or seller_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists sms_log_select on public.sms_log;
create policy sms_log_select on public.sms_log
  for select using (public.is_admin());

drop policy if exists audit_log_select on public.audit_log;
create policy audit_log_select on public.audit_log
  for select using (public.is_admin());

drop policy if exists payment_intents_select on public.payment_intents;
create policy payment_intents_select on public.payment_intents
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.transactions t
      where t.id = any(transaction_ids) and t.buyer_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Grants RPC
-- ---------------------------------------------------------------------------

grant execute on function public.reserve_account(text) to authenticated;
grant execute on function public.release_account(text) to authenticated;
grant execute on function public.expire_reservations() to authenticated, anon;
grant execute on function public.submit_account_payment(text, text, text, text, text) to authenticated;
grant execute on function public.purchase_topup(text, integer, text) to authenticated;
grant execute on function public.mark_notification_read(uuid) to authenticated;
grant execute on function public.mark_all_notifications_read() to authenticated;
grant execute on function public.admin_validate_transaction(text) to authenticated;
grant execute on function public.admin_reject_transaction(text, text) to authenticated;
