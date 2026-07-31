# Lalab Product Authority

<!-- impeccable:product-schema 1 -->

## Product

Lalab is a private two-person workspace for iOS and Android. It combines personal letters,
remembered details, shared planning, reflection, and non-clinical communication support.

The revised core loop is:

**Write → Remember → Plan → Share → Reflect**

Lalab is a personal MVP for exactly two consenting adults, not a public relationship network or
behavioral scoring product.

## Permanent decisions

- Exactly two active partners may belong to a workspace.
- Each person signs in with an email magic link and controls one active workspace.
- Shared couple records default to shared; private reflections, unrevealed check-in answers, Coach
  threads, authentication data, and Papa Jack sessions are private by rule.
- Supabase is canonical. A SQLCipher SQLite cache and idempotent outbox support temporary offline
  use.
- Unlinking immediately stops writes, Realtime, cross-account notifications, and releases. Both
  former members retain independent, immutable archives of formerly shared history.
- Lalab always renders its light Mail Garden appearance, even when the device uses Dark Mode.
- There are no relationship scores, compatibility ratings, streaks, partner performance metrics,
  presence indicators, activity surveillance, screenshot tracking, or pressure-oriented read
  receipts.

## Navigation

The five static tabs are:

1. **Home** — incoming correspondence, next date, recent wish, daily feeling, and one thoughtful
   action.
2. **Together** — segmented Bucket List, Todos, and Notes.
3. **Calendar** — accessible month grid and agenda with explicit one-way Google Calendar export.
4. **Check-in** — private daily reflection, sealed weekly check-in, and help finding the words.
5. **Coach** — optional, private DeepSeek-powered reflection and communication support.

Profiles, reminders, privacy, archives, connections, unlinking, account deletion, and provider
information live behind the persistent paired-avatar workspace control. Home’s bell opens a
privacy-safe actionable Updates list, never a partner activity log.

## Letters

Partners can write recipient-fixed letters with an optional subject, one photo, and up to three
immutable memory snapshots. Drafts and scheduled letters are author-only. A released letter is
immutable and becomes visible to its recipient only at `sent`.

Letter states are `draft`, `scheduled`, `sent`, `delivered`, `read`, and `cancelled`. Delivery means
an authenticated recipient device synchronized and acknowledged the letter. Read means the
recipient deliberately opened the reader. Lalab does not measure dwell time or number of opens.

Scheduled delivery is server-controlled, one-minute granularity, and stored as UTC plus the
author’s IANA timezone. Unlinking cancels unreleased scheduled letters. Notifications remain
generic and contain no letter text or media information.

## Together and Calendar

Bucket items support travel, food, event, place, activity, and other categories. They may contain
one optional private-storage cover image and link to a Calendar event without duplicating the
source wish.

Shared todos support either partner, both, or no assignee; optional due times and reminders; and
open, completed, cancelled, pending, failed, and conflict states. Notes retain joint editing,
attributed author/subject records, explicit private creation, tombstones, and side-by-side conflict
review.

The in-app Calendar contains shared dates, planned wishes, todo deadlines, weekly reminders, and
author-only personal markers. It never reveals private reflection or Coach activity to the partner.
Google Calendar is a per-user, event-level, explicit one-way export. Lalab does not import or read
unrelated Google events.

## Reflection and check-in

A private daily feeling may be `amazing`, `good`, `okay`, `tough`, or `hard`. It opens the user’s
private reflection draft and is never a score, streak, public trend, or partner-visible completion
indicator.

Daily reflections stay author-only. Sharing creates a separate immutable excerpt or shared action;
it never changes the underlying entry’s privacy.

Weekly check-in answers remain author-only until both people submit. The UI may show only each
person’s readiness because it explains the sealed reveal. Both answers reveal atomically, then the
pair chooses one shared next step. A submission can be withdrawn only before reveal.

Papa Jack remains a transient local **Pause → Ground → Listen → Ask → Agree or Exit** guide.

## Coach

Coach is optional private AI-assisted reflection and communication support powered by DeepSeek V4
Pro. It is described as guidance, not professional care. It is not therapy, psychology, diagnosis,
crisis care, medical advice, or an authority on which partner is right.

Each user independently accepts the current DeepSeek disclosure before any provider call. Lalab
sends only that user’s thread and attachments they deliberately select. It never automatically
searches the workspace or includes partner-private reflections, unrevealed check-ins, the partner’s
Coach content, or Papa Jack transcripts.

DeepSeek documents automatic disk-based context caching and no cache-disable parameter. The
consent experience explains this, external processing, possible cross-border processing, and the
difference between deleting Lalab’s copy and provider-side transient cache retention. Revocation
blocks future calls immediately.

The mobile app never receives the DeepSeek key. `DEEPSEEK_API_KEY`, model/base URL, HMAC salt, and
consent policy version are protected Supabase secrets. Without configuration, Coach stays visible
but returns a calm `Coach is not configured yet` state while the rest of Lalab remains operational.

Obvious immediate-danger text bypasses normal generation and receives deterministic safety
guidance. Provider responses are non-streaming structured JSON, bounded, validated, and stripped of
reasoning content. Coach cannot send letters, actions, or external messages automatically.

## Privacy, accessibility, and operations

- Lock-screen text is generic by default.
- Backgrounding conceals cached relationship content.
- Optional biometric/device-credential lock is available.
- Every exposed table has RLS, explicit Data API grants, separate operation policies, and protected
  `WITH CHECK` clauses.
- Private provider credentials and aggregate usage/rate state live outside exposed schemas.
- Logs and usage records contain no message, letter, reflection, check-in, profile, invite, or
  notification text.
- Lora is reserved for editorial headings and letter bodies. Native typography remains authoritative
  for controls, metadata, settings, lists, validation, and calendar cells.
- All text scales; decoration is hidden from accessibility trees; states are not color-only; and
  targets meet 44 pt iOS / 48 dp Android minimums.

## V1 exclusions

No relationship score, sentiment analysis, autonomous AI, model tools, web search, chat between
partners, location tracking, contact scraping, audio recording, payment system, public analytics,
two-way calendar sync, public marketing site, or public app-store release is included.
