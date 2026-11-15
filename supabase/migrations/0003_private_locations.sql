-- Home addresses are shared only with members of the same private space.
-- Live device coordinates are intentionally not persisted: they travel only
-- through the already-private Supabase Presence channel while sharing is on.
create table if not exists public.home_locations (
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  address text not null,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  updated_at timestamptz not null default now(),
  primary key (space_id, user_id)
);

alter table public.home_locations enable row level security;
revoke all on public.home_locations from anon;
grant select, insert, update, delete on public.home_locations to authenticated;

drop policy if exists "pair members read home locations" on public.home_locations;
create policy "pair members read home locations" on public.home_locations
  for select to authenticated
  using (public.is_space_member(space_id));

drop policy if exists "members create own home location" on public.home_locations;
create policy "members create own home location" on public.home_locations
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_space_member(space_id));

drop policy if exists "members update own home location" on public.home_locations;
create policy "members update own home location" on public.home_locations
  for update to authenticated
  using (user_id = (select auth.uid()) and public.is_space_member(space_id))
  with check (user_id = (select auth.uid()) and public.is_space_member(space_id));

drop policy if exists "members delete own home location" on public.home_locations;
create policy "members delete own home location" on public.home_locations
  for delete to authenticated
  using (user_id = (select auth.uid()) and public.is_space_member(space_id));

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'home_locations'
  ) then
    execute 'alter publication supabase_realtime add table public.home_locations';
  end if;
end;
$$;

