# Lalab

Lalab is a permanent-light, private couple workspace for exactly two linked partners. It combines
letters, shared wishes and todos, remembered details, planning, reflection, and optional
AI-assisted communication support without relationship scores, streaks, surveillance, or
autonomous actions.

The app is built with Expo SDK 56, React Native 0.85, strict TypeScript, Expo Router native tabs,
SQLCipher SQLite, SecureStore-managed keys and sessions, an idempotent offline outbox, and a
Supabase PostgreSQL/RLS backend.

## Implemented Mail Garden foundation

- Five adaptive tabs: Home, Together, Calendar, Check-in, and Coach.
- Warm cream, white, dusty-pink, rose, and botanical Mail Garden design with bundled Lora editorial
  typography and native controls for accessibility-critical interaction.
- Recipient-fixed letters with autosaved/offline drafts, server scheduling, one optional photo, up
  to three authorization-safe memory snapshots, generic pushes, and Sent/Delivered/Read history.
- Together segments for categorized bucket-list wishes, optional user-owned covers, shared todos
  with assignment choices, and attributed shared/private notes.
- Accessible month and agenda Calendar with wish-to-event linkage and explicit one-way, per-user
  Google Calendar export.
- Private daily feelings and reflections, deliberate excerpt sharing, sealed atomic weekly
  check-ins, and the transient Papa Jack guide with persistent Exit.
- Optional private DeepSeek V4 Pro Coach with per-user disclosure and consent, explicit attachments
  only, deterministic immediate-danger routing, JSON output validation, pseudonymous provider IDs,
  aggregate usage/rate controls, and a safe not-configured state.
- Email magic links, create/join/recover pairing, privacy-safe deep links, generic notifications,
  SQLCipher caching, optimistic outbox replay, tombstones, and targeted Realtime refresh.
- Immutable shared archives after unlinking, while unsent letters, private reflection, consent, and
  Coach history remain owner-only.

## Local demo and Metro ports

With no configured Supabase client values, Lalab opens an on-device demo:

```powershell
npm install
npm run start
```

Port `8081` is reserved for manual Expo/physical-device work. Automated Metro or web checks use
`8082`:

```powershell
npm run web:automation
npm run start:dev-client:automation
```

Tunnel mode for the user’s development client:

```powershell
npm run start:dev-client:tunnel
```

The project pins `@expo/ngrok`, so a global `ngrok` install is not required. A tunnel carries Metro
traffic only; it does not make Supabase on `127.0.0.1` reachable from a physical phone.

The web target is a layout/interaction verification surface and uses demo data. Private production
testing targets iOS and Android development or internal-distribution builds.

## Supabase setup

1. Create or link the Supabase project in the selected APAC region.
2. Copy `.env.example` to an uncommitted local environment file and add only safe public client
   values.
3. Apply the migrations and deploy the protected functions:

```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
npx supabase functions deploy create-invitation
npx supabase functions deploy accept-invitation
npx supabase functions deploy unlink
npx supabase functions deploy dispatch-push
npx supabase functions deploy dispatch-notification-jobs
npx supabase functions deploy delete-account
npx supabase functions deploy coach-respond
npx supabase functions deploy google-calendar-exchange
npx supabase functions deploy google-calendar-export
npx supabase functions deploy google-calendar-disconnect
```

4. With Docker Desktop running, validate the local database and generate current database types:

```powershell
npm run supabase:start
npm run supabase:test
npm run supabase:types
```

The project’s dedicated local ports are:

```text
API:             http://127.0.0.1:55321
Database:        postgresql://postgres:postgres@127.0.0.1:55322/postgres
Studio:          http://127.0.0.1:55323
Local email UI:  http://127.0.0.1:55324
```

For native local-backend testing:

- Android Emulator: `http://10.0.2.2:55321`
- Physical phone: `http://YOUR_WINDOWS_LAN_IP:55321`

The phone and computer must share a reachable network and Windows Firewall must allow the local API
port. Hosted Supabase is usually simpler for tunnel-based two-device testing.

## Magic-link authentication

Configure:

```text
Scheme:       lalab
Callback:     lalab://auth/callback
Allowlist:    lalab://**
Auth method:  Email magic link
Template:     {{ .ConfirmationURL }}
```

The app calls `signInWithOtp` with `emailRedirectTo: lalab://auth/callback`. The callback restores
the encrypted session and continues to pairing or Home.

## Protected provider configuration

No DeepSeek key, Google secret, Supabase secret/service-role key, refresh credential, or encryption
key belongs in the mobile environment. Configure these names only as protected Supabase secrets:

```text
DEEPSEEK_API_KEY
DEEPSEEK_BASE_URL
DEEPSEEK_MODEL
DEEPSEEK_USER_ID_SALT
COACH_CONSENT_POLICY_VERSION
GOOGLE_OAUTH_CLIENT_IDS
GOOGLE_OAUTH_CLIENT_SECRET
GOOGLE_TOKEN_ENCRYPTION_KEY
NOTIFICATION_WORKER_SECRET
```

Use `https://api.deepseek.com`, `deepseek-v4-pro`, and the same Coach policy version shown by the
current client disclosure. The DeepSeek key will be supplied later; until then Coach intentionally
returns `Coach is not configured yet` and every non-Coach feature continues to work.

Google platform OAuth client IDs are public and use the
`EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`, and
`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` variables in `.env.example`. Allowlist those same IDs in the
server-side `GOOGLE_OAUTH_CLIENT_IDS` secret. Calendar authorization uses code PKCE and the narrow
`calendar.events.owned` scope.

Never paste provider secrets into source files, `.env.example`, app configuration, logs,
screenshots, generated types, commits, or chat.

The Mail Garden migration registers `lalab-release-due-letters` with Supabase Cron at one-minute
granularity. In Supabase Cron, also schedule a one-minute authenticated `POST` to the deployed
`dispatch-notification-jobs` function and provide `x-lalab-worker-secret` from the protected
`NOTIFICATION_WORKER_SECRET` value. The worker claims each pending job once, sends only Lalab’s
generic lock-screen copy, and retries recoverable delivery failures without storing message text.

## Development builds

SQLCipher, the native date/time picker, photo handling, production push behavior, biometrics, and
Google PKCE require a development build; Expo Go is not the release validation environment.

```powershell
npx eas-cli@latest build --profile development
npm run start:dev-client
```

After native dependency changes, install a newly generated development build. JavaScript/TypeScript
changes then update from Metro during development without rebuilding the native binary.

## Verification

```powershell
npm run typecheck
npm run lint
npm test
npm run export:web
```

The repository includes pgTAP suites for core RLS, workspace recovery, and Mail Garden
letter/reflection/Coach isolation. Final release acceptance still requires a migrated hosted
Supabase project, protected provider secrets, EAS/Apple/Google credentials, and two physical
devices for encrypted storage, push, PKCE, deep-link, biometric, unlink/archive, concurrency, and
cross-platform accessibility scenarios.
