# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Lalab serves exactly two consenting adult partners using separate iOS or Android phones. The initial release is a private, functional personal MVP for one couple rather than a public multi-tenant product.

Each partner needs to remember meaningful details, coordinate plans and promises, reflect privately, and complete recurring relationship rituals without being scored, surveilled, or judged.

## Product Purpose

Lalab turns notes, preferences, events, promises, and reflections into small thoughtful actions and calmer communication.

Its core loop is:

**Remember → Consider → Plan → Act → Reflect**

Success means two linked partners can capture useful context quickly, act on it together, complete private and jointly revealed reflections, work through temporary network loss, and trust the shared/private boundary.

## Positioning

Lalab is a shared couple workspace whose recommendations come from the pair's own remembered details and commitments. It supports action and reflection without relationship scores, streaks, public sharing, presence tracking, diagnosis, or AI-authored relationship advice.

## Operating Context

- Each partner signs in using a secure email magic link that opens Lalab on the same device, then joins one active two-person workspace.
- Everyday notes, plans, promises, and profile facts default to shared.
- Daily reflections, unrevealed check-in responses, authentication data, and Papa Jack sessions are private by rule.
- Both partners use the app in brief daily moments, while planning dates and events, during an evening reflection, and during a weekly check-in.
- Temporary offline use is normal. Cached content remains readable and queued writes synchronize when connectivity returns.
- If the pair disconnects, live sharing ends and each partner receives independent access to an immutable archive of formerly shared history.

## Capabilities and Constraints

- Five top-level areas: Today, Notes, Plans, Reflect, and Us.
- Quick Capture supports mentions, events, date ideas, promises, actions, and profile facts.
- Today selects one deterministic thoughtful action from overdue promises, upcoming support opportunities, saved wishes/date ideas, or a gentle fallback prompt.
- Each partner controls their own profile. Partner-authored observations are separate attributed records.
- Daily reflections remain author-only unless a selected excerpt or resulting action is explicitly shared.
- Weekly check-in answers remain sealed until both partners submit, then reveal atomically.
- Papa Jack is a transient, non-clinical Pause → Ground → Listen → Ask → Agree or Exit guide. It records no transcript.
- Notifications are granular and privacy-safe. Lock-screen detail is generic by default.
- Supabase is the canonical backend. The device uses an encrypted offline cache and explicit mutation outbox.
- The application contains no service-role/secret key and relies on RLS plus protected server functions.
- V1 excludes AI advice, sentiment analysis, scoring, streaks, chat, location tracking, contact scraping, audio recording, payments, public analytics, calendar-provider integration, and a public store launch.

## Brand Commitments

- Product name: **Lalab**.
- The name is a personal inside reference and is never given a fabricated public explanation.
- Voice: concise, warm, inclusive English; calm rather than clinical or overly sentimental.
- Visual direction: a private Correspondence Desk using pink and neutrals, letter sheets, envelope states, restrained postmarks, and native platform controls.
- The reference information sheet at `ChatGPT Image Jul 30, 2026, 12_22_40 AM.png` supplies feature intent only. Its Better Together name, hands-and-heart icon, rainbow feature cards, and illustrated couple are not visual authority.

## Evidence on Hand

- The reference information sheet supplies the original concept, process loop, feature list, and sample dashboard.
- The user confirmed the two-account shared workspace, Supabase backend, shared-by-default model, email magic-link authentication, answer-then-reveal check-ins, read-only archives after unlinking, core-loop MVP breadth, Papa Jack inclusion, adaptive iOS/Android target, Lalab name, new mark, English-first copy, and Correspondence Desk direction.
- No production Supabase project, credentials, EAS project, real user content, testimonials, metrics, pricing, or public claims are present. Future work must not fabricate them.

## Product Principles

1. Help, never score.
2. Shared without surveillance.
3. Small actions over generic advice.
4. Calm and reversible during vulnerable moments.
5. Native operation before decorative expression.

## Accessibility & Inclusion

- Copy does not assume gender, orientation, marriage, cohabitation, or a particular household structure.
- Support system text scaling, screen readers, increased contrast, dark appearance, Reduce Motion/Remove Animations, keyboard navigation on web, and platform-native back behavior.
- Minimum targets are 44 pt on iOS and 48 dp on Android.
- Color never carries privacy, state, or validation meaning by itself.
