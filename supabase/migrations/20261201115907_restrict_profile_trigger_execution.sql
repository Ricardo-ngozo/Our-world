-- This helper exists only for the membership insert trigger, never as an API RPC.
revoke all on function public.ensure_space_member_profile() from public, anon, authenticated;
