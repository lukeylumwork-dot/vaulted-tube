-- Private vault: only the owner's account can view, add, change or upload anything.
--
-- The owner is stored by user id in private.vault_owner. Until a row is added
-- there, nobody has access. See "Private access" in README.md.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists private.vault_owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users(id) on delete cascade
);
alter table private.vault_owner enable row level security;
revoke all on private.vault_owner from public, anon, authenticated;

-- Security definer so policies can check the owner without exposing the table.
create or replace function private.is_vault_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.vault_owner where user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_vault_owner() from public, anon;
grant execute on function private.is_vault_owner() to authenticated;

-- Lets the app tell a signed-in visitor that the vault isn't theirs.
create or replace function public.is_vault_owner()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.is_vault_owner();
$$;
revoke all on function public.is_vault_owner() from public, anon;
grant execute on function public.is_vault_owner() to authenticated;

-- Catalog tables: drop every existing policy, then allow the owner only.
do $$
declare
  t text;
  p record;
begin
  foreach t in array array[
    'videos', 'performers', 'tags', 'collections',
    'video_performers', 'video_tags', 'collection_videos', 'user_preferences'
  ] loop
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;

    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format(
      'create policy "vault owner only" on public.%I for all to authenticated '
      'using ((select private.is_vault_owner())) '
      'with check ((select private.is_vault_owner()))', t);
  end loop;
end
$$;

-- Uploaded files: private buckets, readable only by the owner or through a
-- signed link the owner's session created.
update storage.buckets set public = false where id in ('thumbnails', 'videos');

drop policy if exists "public read thumbnails" on storage.objects;
drop policy if exists "authenticated upload own thumbnails" on storage.objects;
drop policy if exists "authenticated update own thumbnails" on storage.objects;
drop policy if exists "authenticated delete own thumbnails" on storage.objects;
drop policy if exists "public read videos storage" on storage.objects;
drop policy if exists "authenticated upload own videos" on storage.objects;
drop policy if exists "authenticated update own videos" on storage.objects;
drop policy if exists "authenticated delete own videos" on storage.objects;
drop policy if exists "vault owner only" on storage.objects;

create policy "vault owner only"
on storage.objects
for all
to authenticated
using (
  bucket_id in ('thumbnails', 'videos')
  and (select private.is_vault_owner())
)
with check (
  bucket_id in ('thumbnails', 'videos')
  and (select private.is_vault_owner())
  and split_part(name, '/', 1) = (select auth.uid())::text
);
