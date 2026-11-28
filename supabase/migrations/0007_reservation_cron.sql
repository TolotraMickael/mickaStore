-- Expiration serveur des réservations. Le client appelle déjà
-- expire_reservations(), mais un cron évite de laisser des comptes bloqués
-- lorsque toutes les sessions sont fermées.

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;

    begin
      perform cron.unschedule('mickastore-expire-reservations');
    exception when others then
      null;
    end;

    perform cron.schedule(
      'mickastore-expire-reservations',
      '*/1 * * * *',
      'select public.expire_reservations();'
    );
  else
    raise notice 'pg_cron indisponible : expiration des réservations uniquement via RPC client';
  end if;
end $$;
