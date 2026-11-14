-- Invitation lifecycle and self-service data controls.
create table if not exists public.space_invitations (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  invited_user_id uuid not null unique references auth.users(id) on delete cascade,
  invited_email text not null,
  display_name text not null default 'My person',
  status text not null default 'pending' check (status in ('pending','accepted','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '1 hour'),
  accepted_at timestamptz
);

alter table public.space_invitations enable row level security;
drop policy if exists "space members view invitation status" on public.space_invitations;
create policy "space members view invitation status" on public.space_invitations
  for select to authenticated using (public.is_space_member(space_id));
drop policy if exists "invitee accepts their invitation" on public.space_invitations;
create policy "invitee accepts their invitation" on public.space_invitations
  for update to authenticated using (invited_user_id=auth.uid() and status='pending')
  with check (invited_user_id=auth.uid() and status='accepted');
grant select on public.space_invitations to authenticated;
revoke update on public.space_invitations from authenticated;
grant update (status) on public.space_invitations to authenticated;
revoke all on public.space_invitations from anon;

drop policy if exists "users delete their own daily answer" on public.daily_answers;
create policy "users delete their own daily answer" on public.daily_answers
  for delete to authenticated using (user_id=auth.uid() and public.is_space_member(space_id));

