import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.117.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('APP_ORIGIN') || '',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req: Request) => {
  const appOrigin = Deno.env.get('APP_ORIGIN');
  if (!appOrigin || req.headers.get('origin') !== appOrigin) return json(403, { error: 'This app is not allowed to send invitations.' });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed.' });

  const authorization = req.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return json(401, { error: 'Sign in before sending an invitation.' });
  const url = Deno.env.get('SUPABASE_URL')!;
  const publishableKeys = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}');
  const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
  const publishableKey = publishableKeys.default || Deno.env.get('SUPABASE_ANON_KEY');
  const secretKey = secretKeys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!publishableKey || !secretKey) return json(500, { error: 'Supabase function keys are not configured.' });
  const caller = createClient(url, publishableKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const admin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await caller.auth.getUser();
  if (authError || !authData.user) return json(401, { error: 'Your sign-in has expired. Sign in again.' });

  let input: { email?: string; display_name?: string };
  try { input = await req.json(); } catch { return json(400, { error: 'Invalid request.' }); }
  const email = input.email?.trim().toLowerCase();
  const displayName = input.display_name?.trim().slice(0, 60) || 'My person';
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: 'Enter a valid email address.' });
  if (email === authData.user.email?.toLowerCase()) return json(400, { error: 'Use your partnerâ€™s email address.' });

  const { data: memberships, error: membershipError } = await admin.from('space_members').select('space_id').eq('user_id', authData.user.id);
  if (membershipError || memberships?.length !== 1) return json(403, { error: 'Only a member of one private space can send its invitation.' });
  const spaceId = memberships[0].space_id;
  const { data: previousInvite, error: previousInviteError } = await admin.from('space_invitations').select('*').eq('space_id', spaceId).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (previousInviteError) return json(500, { error: 'Could not check the existing invitation.' });
  if (previousInvite?.status === 'pending' && new Date(previousInvite.expires_at) > new Date()) {
    return json(409, { error: 'An invitation is already pending. Ask your person to check their inbox.' });
  }
  if (previousInvite?.status === 'pending') {
    const { data: invitedAccount, error: invitedAccountError } = await admin.auth.admin.getUserById(previousInvite.invited_user_id);
    if (invitedAccountError) return json(500, { error: 'Could not check the expired invitation account.' });
    if (invitedAccount.user?.email_confirmed_at) return json(409, { error: 'The invite was opened but not finished. Ask your person to use â€œForgot your password?â€ on the sign-in page.' });
    const { error: removeExpiredError } = await admin.auth.admin.deleteUser(previousInvite.invited_user_id);
    if (removeExpiredError) return json(500, { error: 'Could not clear the expired invitation. Remove its unconfirmed user from Supabase Auth, then try again.' });
  }
  const { data: people, error: peopleError } = await admin.from('space_members').select('user_id').eq('space_id', spaceId);
  if (peopleError) return json(500, { error: 'Could not check the space membership.' });
  if ((people?.length || 0) !== 1) return json(409, { error: 'This space already has two members or needs owner setup.' });

  const { data: invitation, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: `${appOrigin}/?invite=1`, data: { display_name: displayName } });
  if (inviteError || !invitation.user) return json(400, { error: inviteError?.message || 'The invitation could not be sent.' });
  const { error: addError } = await admin.from('space_members').insert({ space_id: spaceId, user_id: invitation.user.id, display_name: displayName });
  if (addError) {
    await admin.auth.admin.deleteUser(invitation.user.id);
    return json(500, { error: 'The invitation was created but could not be connected to your space. Please retry.' });
  }
  const { error: statusError } = await admin.from('space_invitations').insert({
    space_id: spaceId,
    invited_user_id: invitation.user.id,
    invited_email: email,
    display_name: displayName,
    status: 'pending',
    expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  });
  if (statusError) {
    await admin.from('space_members').delete().eq('space_id', spaceId).eq('user_id', invitation.user.id);
    await admin.auth.admin.deleteUser(invitation.user.id);
    return json(500, { error: 'The invitation could not be saved. Please retry.' });
  }
  return json(200, { ok: true, expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString() });
});

