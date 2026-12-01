# Our Little World

A React 19 + Vite app for a private couple space. Supabase provides password authentication, Postgres storage with row-level security, realtime chat/presence, and private object storage. The UI follows the supplied warm cream, rose and burgundy mockup with responsive desktop navigation and mobile bottom navigation.

## Run it locally

Requirements: Node.js 20.19+ and npm.

```sh
npm install
Copy-Item .env.example .env.local
# Fill in the two Supabase values in .env.local
npm run dev
```

Open the localhost address Vite prints. The app deliberately has no demo login and no local fake messages: it stays on the setup screen until the Supabase URL and publishable key are configured. Keep `.env.local` and all Supabase secret/service-role keys out of Git and out of the browser. Only the publishable/anon key belongs in `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Fresh Supabase setup and partner invitation

These steps are for a new Supabase project. Your space stays private to you and one invited partner. Public sign-ups stay disabled; your girlfriend receives an email invitation and chooses her own password.

### 1. Create a new Supabase project and get the app keys

1. Sign in at [Supabase Dashboard](https://supabase.com/dashboard) and choose **New project** under your organization.
2. Name it (for example, Our Little World), choose a database password, and save that password somewhere safe. This is the Postgres database password; it is not your app login password.
3. Choose a region close to where you and your girlfriend will use the app, then create the project and wait until the project dashboard says it is ready.
4. Open **Connect** or **Project Settings → API Keys**. Copy the **Project URL** and the **Publishable key** (usually starts with sb_publishable_). The publishable key is designed for the browser; do not copy a Secret key into the app.
5. In the repository root, copy .env.example to .env.local and put the copied values there:

    VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
    VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY

For local development, save this file beside package.json in the Our-world folder. For a deployed app, add those same two variable names in the hosting provider’s environment-variable settings and redeploy. Never create a VITE_ variable for a Secret or service-role key.

### 2. Restrict email sign-in to invitations

1. In the Supabase project, open **Authentication → Sign In / Providers → Email** (in some dashboard versions this appears under **Authentication → Providers → Email**).
2. Turn **Allow new users to sign up** off.
3. Leave **Confirm email** on.
4. Save the settings.

This prevents public registration. The app’s server-side invitation function uses Supabase’s Auth Admin invitation API for the one partner you invite. Supabase documents user invitations as an admin action that must run on a trusted server or from the Dashboard.

### 3. Set the allowed return URLs

1. Open **Authentication → URL Configuration**.
2. Set **Site URL** to the app’s origin, with no path. For local development use http://localhost:5173. For a deployed app use its HTTPS origin, for example https://our-world-bmxt.onrender.com.
3. Under **Redirect URLs**, add http://localhost:5173/** for local development.
4. Also add your deployed URL pattern, for example https://our-world-bmxt.onrender.com/**. Keep both entries if you use both local development and the deployed app.
5. Save the configuration.

The invite flow returns to the app with an invite query parameter so it can show your girlfriend the password setup form. The wildcard entries allow that callback URL. Supabase requires redirect destinations to match its allow-list.

### 4. Create your own first account

The first account is created from the Dashboard because there is no space owner yet who could send an in-app invitation.

1. Open **Authentication → Users**.
2. Choose **Add user → Send invitation**.
3. Enter your own email address and send the invitation.
4. Open the newest Supabase email on the device/browser where you plan to use the app. Follow the link and finish setting up your account.
5. Return to **Authentication → Users** and copy the UUID shown for your user. You will use it in the SQL step.

### 5. Create the private tables and your one-member space

1. Open **SQL Editor → New query**.
2. Open [supabase/migrations/0001_private_pair.sql](supabase/migrations/0001_private_pair.sql) in this repository, copy its entire contents into the SQL Editor, and click **Run** once. Wait for the success message. This creates the tables and RLS policies, private media storage, Realtime policies, and the database rule allowing at most two members in a space. If you already ran this migration in this new project, do not run it a second time.
3. Create the space. You can change the date to your relationship start date:

    insert into public.spaces (name, start_date)
    values ('Our Little World', '2025-11-03')
    returning id;

4. Copy the UUID returned by that query. In a new SQL query, replace both placeholders below with the returned space UUID and your Auth user UUID from step 4, then run it:

    insert into public.space_members (space_id, user_id, display_name)
    values ('PASTE_SPACE_UUID', 'PASTE_YOUR_AUTH_USER_UUID', 'Your name');

Only your account belongs to the space at this point. The app now allows you to sign in and open Settings to invite your girlfriend.

### 6. Deploy the partner invitation function

1. In the dashboard, open **Edge Functions** in the left navigation.
2. Choose **Deploy a new function → Via Editor**.
3. Name the function exactly invite-partner.
4. Open [supabase/functions/invite-partner/index.ts](supabase/functions/invite-partner/index.ts) in this repository. Copy the entire file into the Dashboard editor, replacing its starter code.
5. Keep the function’s JWT verification enabled. The function validates the signed-in caller and checks their space membership itself.
6. Click **Deploy function** and wait for the deployment success message. Supabase supports deploying Edge Functions directly from this editor without installing the CLI.

The function uses Supabase’s automatically provided project URL and API key environment variables (new publishable/secret keys, with fallback support for legacy anon/service-role variables). You should not paste a Supabase secret key into the source code or frontend.

### 7. Configure the function and the web app

1. In **Edge Functions → Secrets**, add a secret named APP_ORIGIN. Set its value to the exact origin where the app is running: http://localhost:5173 for local testing, or https://our-world-bmxt.onrender.com for your deployed site. Do not include a trailing slash. Save it.
2. For local use, make sure .env.local contains the Project URL and Publishable key from step 1. In the Our-world folder, run npm install once if dependencies are not installed, then run npm run dev. Open the localhost URL Vite prints; normally it is http://localhost:5173.
3. For hosting, add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to the host’s environment variables, then trigger a fresh deployment. Set APP_ORIGIN to that same production origin in Supabase.
4. If you switch between local and production, update APP_ORIGIN to the one you are currently testing. The function checks the browser origin as a security measure.

Supabase’s Secret key bypasses Row Level Security. Never expose it in browser code, Git, or a VITE_ variable. Supabase already supplies its backend keys to Edge Functions; only APP_ORIGIN is an additional function secret for this app.

### 8. Send your girlfriend the invitation and check both accounts

1. Sign in to the app using the account you created in step 4.
2. Open **Settings → Invite your person**.
3. Enter your girlfriend’s email address and a display name, then click **Send invitation**.
4. She opens the latest invitation email, follows its link to your app, and chooses her own password on the password setup screen. She can then sign in with her own email and password.
5. Confirm both of you can open the shared space. The owner’s Settings should show that the space is full. An unrelated account without a membership should not see your space data.

If the email link expires or was already used, send a fresh invitation from Supabase after resolving the pending user according to the Auth Users list; do not add anyone by putting secret keys in the browser. Messages, photos and other content are private to space members under the database policies. This app is not end-to-end encrypted.

### What access means here

The app is restricted to the two Supabase Auth users enrolled in the same space. The owner sends the partner invitation from Settings; the invited person sets her own password. Supabase Auth verifies passwords; database RLS, not hidden UI, enforces access. Supabase-hosted storage is private and media is displayed via expiring signed URLs. Network traffic uses HTTPS when deployed. **This is not end-to-end encrypted:** the Supabase project owner and the service provider operate the backend and can technically access stored content. If you require that even the backend cannot read messages, a separately designed and reviewed end-to-end encryption/key recovery system is still needed. Never put the service-role key in this frontend.

### Apply the shared-space upgrades

Before deploying these invitation and privacy changes, run `supabase/migrations/0002_shared_upgrade_controls.sql` once in the Supabase SQL Editor. Then deploy the updated `invite-partner` Edge Function. The function records pending invites and uses a one-hour expiry; keep Supabase Auth email OTP expiry set to 3600 seconds so the displayed expiry matches the invitation link. The app then shows pending, accepted, and expired states. An unused expired invite can be replaced from Settings; a link that was already opened should use password recovery instead.

The export is a JSON copy of shared text and metadata; attached private media remains in Storage. “Delete my contributions” removes the signed-in member’s own messages, records, daily answer, and their associated private media. This deletion cannot be undone.

### Create an additional private space

An owner account can belong to more than one isolated two-person space. From Settings, use **Start fresh with Itumeleng** to create a new space and invite her. The selected space gets its own member rows, profiles, messages, memories, map settings, and private media paths; existing spaces and data are not moved. The owner can switch spaces from the top bar. Each space still has a two-member limit.

For an existing Supabase project, apply the new migrations in timestamp order: `supabase/migrations/20261201115028_separate_spaces_and_scoped_profiles.sql`, `supabase/migrations/20261201115907_restrict_profile_trigger_execution.sql`, then `supabase/migrations/20261201120015_restrict_space_helper_api_access.sql`. Deploy the updated `supabase/functions/invite-partner/index.ts` as `invite-partner`, then redeploy the static app. Keep the project URL and publishable key in the Render environment as before.

### Create an additional private space

An owner account can belong to more than one isolated two-person space. From Settings, use **Start fresh with Itumeleng** to create a new space and invite her. The selected space gets its own member rows, profiles, messages, memories, map settings, and private media paths; existing spaces and data are not moved. The owner can switch spaces from the top bar. Each space still has a two-member limit.

For an existing Supabase project, apply `supabase/migrations/20261201115028_separate_spaces_and_scoped_profiles.sql` once, then deploy the updated `supabase/functions/invite-partner/index.ts` as `invite-partner`. Redeploy the static app after those backend changes. Keep the project URL and publishable key in the Render environment as before.
## Build and deploy

Build the static production site locally:

```sh
npm run build
npm run preview
```

The deployable files are in `dist/`.

### Give the second Render app a different install icon

The original app keeps the burgundy and rose heart icon. To use the blue and gold heart on a second deployment, open that Render service's **Environment** page and add `VITE_APP_VARIANT` with value `second`, then save and redeploy. Leave this variable unset on the original service. Vite applies the icon and PWA manifest at build time. If the app was already installed on a phone, remove the old home-screen shortcut and add it again after the redeploy so the phone refreshes its cached icon.

### Deploy with Vercel

1. Push this project to a Git repository you control.
2. In Vercel, choose **Add New → Project** and import that repository.
3. Use the Vite preset. The build command is `npm run build`; the output directory is `dist`.
4. In **Project → Settings → Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for Production (and Preview only if you want preview builds to connect to real data).
5. Deploy, copy the HTTPS domain, set it as Supabase Auth's **Site URL**, and add that exact domain to **Redirect URLs** before sending production invitations.

### Deploy with Netlify

1. Push this project to a Git repository you control and import it in Netlify.
2. Set build command to `npm run build` and publish directory to `dist`.
3. In **Site configuration → Environment variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Deploy, then add the assigned HTTPS domain to Supabase Auth's allowed redirect URLs.

Vite's SPA fallback should serve `index.html` for app routes. Redeploy after changing an environment variable because Vite embeds `VITE_` values at build time. Keep the database migration in version control and back up the Supabase project.

## Send it to your partner and install it on a phone

1. Finish the Supabase setup and deploy the app. Send your partner the deployed HTTPS URL (not the `file:///...` prototype address).
2. Send their Supabase invitation to the exact email address you added as the second member. They accept the invitation, set a password, then visit your app URL and sign in. Share the site URL privately; the URL alone does not grant access.
3. The app is a Progressive Web App. On Android, open the HTTPS site in Chrome and choose **Install app** or **Add to Home screen** from the browser menu. On iPhone, open it in Safari, tap **Share**, then **Add to Home Screen**. The installed icon opens the same secure web app. Keep using the same invited login on both phone and computer.

## Included app features

- Invite-only sign-in, password reset, paired-member gate, member limit in SQL, private media storage.
- Realtime one-to-one text chat, typing/presence, read receipts, replies, edit/delete your own messages, search, reactions, pin/star flags, links, and private image/video/audio uploads and voice recording.
- Relationship dashboard and day counter, private-until-both-answer daily question, mood check-ins, love pings, saved compliments, memories, journal notes, milestone timeline, songs, Open When letters with unlock times, map-place records, collaborative bucket items, date ideas and couple prompts/games.
- Responsive desktop/mobile layouts, dark appearance, app manifest, service worker, and browser install flow.
- Cute, private live alerts for partner messages and shared additions such as songs, journal entries, memories, letters, and plans. A live header tracker shows which section each member is viewing while online.

## Current limits to understand before relying on it

- The map displays OpenStreetMap tiles and places you give it latitude/longitude for; there is no geocoding/address search. The tile provider can observe map tile requests, so don’t add sensitive locations if that metadata exposure is unacceptable.
- Shared songs store their official link and notes; playback happens on the linked music service, not inside the app.
- Couple games are lightweight shared prompts/answers, not a full multiplayer game engine with synchronized rounds, game-specific scoring, and relationship statistics.
- Message and partner-activity alerts are permission-gated in Settings and arrive while the app is open (including a backgrounded tab when browser notifications are allowed). The live section tracker only shows a member while their app is connected. Reliable push while the app is fully closed needs a push provider, VAPID keys and a server/Edge Function; this app does not configure that provider.
- The JSON export does not embed media files, and deleting contributions only removes content created by the signed-in member.
- The PWA caches the application shell only. Messaging, sign-in and media need an internet connection.
- Confirm the relationship start date and the two display names during setup. Back up the Supabase project before storing irreplaceable memories.

