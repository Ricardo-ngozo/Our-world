-- RLS and the daily-answer query need these checks only for signed-in users.
revoke all on function public.can_reveal_daily_answers(uuid, date) from public, anon;
grant execute on function public.can_reveal_daily_answers(uuid, date) to authenticated;

revoke all on function public.is_space_member(uuid) from public, anon;
grant execute on function public.is_space_member(uuid) to authenticated;

-- These functions run only through database triggers, never as client RPCs.
revoke all on function public.enforce_two_members() from public, anon, authenticated;
revoke all on function public.ensure_space_member_profile() from public, anon, authenticated;
