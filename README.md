# Lalab

Lalab is a private couple workspace for exactly two linked partners. It turns remembered details,
plans, promises, and recurring reflection into small thoughtful actions without relationship
scores, streaks, surveillance, or AI advice.

The app is an Expo SDK 56 / React Native 0.85 project with strict TypeScript, Expo Router native
tabs, a SQLCipher working copy, SecureStore-managed keys and auth sessions, an idempotent offline
outbox, and a Supabase PostgreSQL/RLS backend.

## What is implemented

- Five adaptive tabs: Today, Notes, Plans, Reflect, and Us.
- Correspondence Desk visual system with an original two-sheet Lalab mark and app-icon exports.
- Quick Capture for mentions, events, date ideas, promises, actions, and profile facts.
- Shared-by-default capture with an immediately visible private alternative.
- Deterministic Today action priority and pending/snoozed/completed states.
- Searchable notes, planning history, private daily reflection, atomic weekly check-in reveal, and
  the transient Papa Jack guide.
- Passwordless email magic links, native auth callbacks, create/join/wait/revoke pairing routes, and invite deep links.
- SQLCipher cache on native, SecureStore key management, optimistic writes, outbox replay,
  tombstones, version-gated updates, and scoped Realtime refresh.
- Contextual local notification permission, generic remote push bodies, and optional app lock.
- Supabase schema, explicit grants, RLS policies, transactional pairing/check-in/archive RPCs,
  Edge Functions, and pgTAP policy fixtures.

## Local demo

With no `.env.local`, Lalab opens in a clearly labeled on-device demo workspace:

```powershell
npm install
npm run start
```

Port `8081` is intentionally reserved for manual Expo/physical-phone testing. Automated web/dev
client checks use:

```powershell
npm run web:automation
npm run start:dev-client:automation
```

Both commands explicitly use port `8082`.

For physical-phone testing across networks, tunnel mode uses the project-pinned `@expo/ngrok`
package rather than relying on a globally installed executable:

```powershell
npm run start:dev-client:tunnel
```

This manual command keeps Metro on reserved port `8081`. Automated tunnel verification uses
`npm run start:dev-client:tunnel:automation` on port `8082`. Tunnel mode carries Metro traffic
only; it does not make a Supabase server on `127.0.0.1` reachable from the phone.

The web target is a layout and interaction-verification surface only. It is intentionally forced
into demo mode so relationship data and auth sessions cannot fall back to plaintext browser
storage. The private release targets are iOS and Android development/internal builds.

## Supabase setup

1. Create a Supabase project in the selected APAC region.
2. Copy `.env.example` to `.env.local` and add only the project URL and publishable client key.
   Never add a secret or service-role key to the mobile environment.
3. Link and apply the local migration:

```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
npx supabase functions deploy create-invitation
npx supabase functions deploy accept-invitation
npx supabase functions deploy unlink
npx supabase functions deploy dispatch-push
npx supabase functions deploy delete-account
```

4. Generate database types after the local stack is running:

```powershell
npm run supabase:start
npm run supabase:types
npm run supabase:test
```

Docker Desktop must be running for the local Supabase stack and pgTAP suite.

Lalab uses a dedicated local port range so it can run alongside other Supabase projects:

```text
API:             http://127.0.0.1:55321
Database:        postgresql://postgres:postgres@127.0.0.1:55322/postgres
Studio:          http://127.0.0.1:55323
Local email UI:  http://127.0.0.1:55324
```

After `npm run supabase:start`, copy the local publishable key printed by the CLI into your
uncommitted `.env.local` when you want the native app to use the local backend. Choose the API
host for the device being tested:

- Windows-hosted web or an emulator that shares the host network: `http://127.0.0.1:55321`
- Android Emulator: `http://10.0.2.2:55321`
- Physical phone: `http://YOUR_WINDOWS_LAN_IP:55321` while both devices are on the same network

Windows Firewall must allow the physical phone to reach port `55321`. The existing hosted-project
values can remain in `.env` for hosted testing.

### Magic-link authentication settings

Configure the Supabase project with:

```text
Scheme:       lalab
Callback:     lalab://auth/callback
Allowlist:    lalab://**
Auth method:  Email magic link
```

Under Authentication → URL Configuration, add `lalab://**` to the redirect URL allowlist. Under
Authentication → Email Templates → Magic Link, the link target must be:

```html
{{ .ConfirmationURL }}
```

The app passes `lalab://auth/callback` as `emailRedirectTo`. The callback accepts both Supabase
implicit-flow token fragments and PKCE authorization codes, stores the resulting session in the
encrypted native database adapter, and then continues to workspace pairing or Today.

## Development builds

SQLCipher and production push notification behavior require a development build; they are not
available for complete testing in Expo Go.

```powershell
npx eas-cli@latest init
npx eas-cli@latest build --profile development
npm run start:dev-client
```

After `eas init`, set `EXPO_PUBLIC_EAS_PROJECT_ID` in the build environment. The committed
`eas.json` contains development, private internal-distribution, and production profiles; public
store submission remains outside this MVP.

## Verification

```powershell
npm run lint
npm run typecheck
npm test
npm run export:web
```

The repository also contains `supabase/tests/database/rls.sql` for direct policy verification.
Complete release acceptance still requires a linked Supabase project, running Docker for the local
database suite, EAS/Apple/Google credentials, and two physical devices for encrypted persistence,
push, deep-link, biometric, unlink/archive, and cross-device concurrency scenarios.
