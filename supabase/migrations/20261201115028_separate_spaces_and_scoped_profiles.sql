-- Allow one signed-in owner account to switch among isolated two-person spaces.
-- Each space still has its own 2-member trigger and RLS membership boundary.
alter table public.profiles drop constraint if exists profiles_pkey;
alter table public.profiles add constraint profiles_pkey primary key (space_id, user_id);

-- Backfill the signed-in owner into the new space when the owner member is created.
-- Keep a member's profile unique within each space, while allowing that user to
-- have distinct profile settings in multiple spaces.
create or replace function public.ensure_space_member_profile()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  insert into public.profiles (user_id, space_id, nickname)
  values (new.user_id, new.space_id, new.display_name)
  on conflict (space_id, user_id) do nothing;
  return new;
end $$;

drop trigger if exists create_profile_for_space_member on public.space_members;
create trigger create_profile_for_space_member
after insert on public.space_members
for each row execute function public.ensure_space_member_profile();

-- loadSpace fetches all memberships for the signed-in account.
create index if not exists space_members_user_id_idx
  on public.space_members (user_id, space_id);
