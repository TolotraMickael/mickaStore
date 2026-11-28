-- Preuves de paiement privées dans Supabase Storage.
-- Le chemin est <buyer_id>/<group_id>/<account_id>.jpg : le premier segment
-- appartient toujours à l'utilisateur connecté, ce qui suffit pour la RLS.

insert into storage.buckets (id, name, public)
values ('account-proofs', 'account-proofs', false)
on conflict (id) do update set public = false;

drop policy if exists account_proofs_insert_own on storage.objects;
create policy account_proofs_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'account-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists account_proofs_select_owner_or_admin on storage.objects;
create policy account_proofs_select_owner_or_admin on storage.objects
  for select to authenticated
  using (
    bucket_id = 'account-proofs'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );
