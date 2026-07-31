---
name: Lalab
description: A private Mail Garden for two people.
---

# Design System: Lalab Mail Garden

## Creative north star

Lalab feels like correspondence placed in a small shared garden: warm paper, dusty-pink envelopes,
botanical edges, and a few carefully placed hearts. It is intimate without becoming childish,
ceremonial, or visually noisy.

One dominant object or action leads the first viewport. Dense content such as todos, notes, settings,
and calendar cells remains flat, familiar, and platform-native. Decorations never overlap editable
text, keyboards, touch targets, metadata, or dense data.

## Visual reference matrix

| Supplied reference | Production authority | Required refinement |
|---|---|---|
| Incoming-letter Home | Sealed envelope as first-view focal object, avatars, bell, date/wish summaries, daily feeling | No content preview before opening; no generated portraits; preserve native tabs |
| New Letter | Fixed recipient, paper inside envelope, large reading field, schedule and send actions | Native multiline input, scalable text, autosave states, one photo, privacy-safe notice |
| Shared bucket list | Editorial title, category filters, wish/planned count, optional image, add-wish action | Flatter native list, licensed/user media only, no likes or popularity |
| Couple calendar | Month grid, selected-day agenda, source linkage, connection row | `Connected`, never misleading `Synced`; native agenda alternative; no private activity inference |
| Reflection/check-in | Daily prompt, explicit private/share choice, readiness, help finding words | No mood score, no partner completion pressure, atomic reveal, non-clinical Coach language |

The mockups define hierarchy and atmosphere. They are not runtime assets, pixel-perfect
specifications, or permission to reproduce generated people, photography, or unlicensed artwork.

## Permanent light palette

Lalab ignores device appearance and always uses the light paper world.

| Role | Value | Use |
|---|---:|---|
| Background | `#FCF8F5` | Warm cream workspace |
| Paper | `#FFFDFC` | Letters, forms, lists |
| Soft blush | `#F7E8E6` | Selected filters and quiet surfaces |
| Envelope pink | `#EBC8C5` | Envelopes and folded shared moments |
| Primary rose | `#AD4F5B` | Accessible primary actions |
| Deep rose | `#8D3E49` | Links, icons, selected navigation |
| Warm charcoal | `#2B2426` | Primary text |
| Taupe | `#776A68` | Supporting text |
| Botanical olive | `#7B8063` | Decorative leaves only |
| Success | `#34745B` | Completed/connected plus a text label |
| Warning | `#8F601B` | Recoverable attention plus a text label |
| Error | `#B3261E` | Validation/destructive states plus copy |

Cream and white occupy roughly 75–80% of every screen. Pink marks meaningful action and
correspondence state; it does not tint every surface.

## Typography

- **Lora Semibold:** top-level editorial headings and meaningful section titles.
- **Lora Regular:** letter bodies and short reflective prompts.
- **Native San Francisco/Roboto roles:** tabs, buttons, inputs, metadata, filters, settings,
  validation, calendar cells, and data-heavy lists.

All text supports system scaling. Startup may wait briefly for bundled Lora but falls back safely on
font error. At extreme accessibility sizes, layouts simplify into stacked paper surfaces and the
Calendar provides an agenda interpretation.

## Components

- `PartnerHeader`: editorial title plus accessible paired-avatar workspace control and optional
  Updates bell.
- `BotanicalSprig`: code-native SVG decoration, always excluded from the accessibility tree.
- `MailboxHero`: sealed incoming/empty correspondence focal object with no private preview.
- `Postmark`: date orientation without gamification.
- `CorrespondenceTray` / `TrayRow`: shallow staging for upcoming shared information.
- `SegmentedControl`: native-feeling Bucket List, Todos, and Notes selection.
- `FeelingSelector`: five labeled private feelings; face marks are supplementary.
- `PaperRow`: the standard flat data/list row.
- `VisibilitySelector`: labeled Shared/Private destination.
- `StatusChip`: text metadata for sync/privacy/completion; never color-only.
- `PrimaryButton` / `SecondaryButton` / `TextButton`: routine controls without decorative seals.

## Screen composition

### Home

Time-aware greeting, paired avatars, Updates bell, date postmark, then one dominant sealed envelope.
Unread copy is `A letter is waiting`; empty copy is `Write something for your person`. The next date
and newest wish sit in a shallow correspondence tray. The private feeling and deterministic action
follow below.

### Together

Editorial title, native segmented selection, search, optional category capsules, an operational
wish/planned count, and flat rows. Cover images are optional, user-owned, and never required for
meaning.

### Calendar

Connection row, month navigation, accessible seven-column grid, explicit legend, selected-day
agenda, then native add/export actions. Date markers include labels in the accessibility name and
private markers never appear to the partner.

### Check-in

Private daily prompt first, followed by weekly readiness and help-finding-the-words paths. Readiness
uses labels and sealed envelopes. Revealed answers become paired reading surfaces, stacking at large
text sizes.

### Coach

Private disclosure and limits appear before mode choices. Threads use calm paper bubbles with
explicit ownership and provider boundaries. Safety guidance replaces ordinary generation; Exit and
Back remain native and available.

## Motion and interaction

One restrained envelope open/fold or stamp motion may accompany meaningful correspondence state.
Reduce Motion uses a crossfade or immediate change. Routine list, settings, capture, and calendar
interactions use native feedback and gestures.

The envelope is always a visual frame around native inputs. Cursor movement, selection, dictation,
keyboard scrolling, autofill, date/time pickers, system photo picking, Back, and safe areas remain
platform-owned.

## Accessibility and safety rules

- Minimum targets: 44 pt iOS, 48 dp Android.
- Decorations are hidden from screen readers.
- Pink, flowers, hearts, icons, and emoji never carry status alone.
- No tiny gray metadata; Taupe text must retain verified contrast at its final size.
- No generated sample portraits or unlicensed photography.
- No serif on controls, filters, tab labels, validation, settings, or calendar cells.
- No wax seal on routine actions.
- No scoring, streaks, likes, partner activity tracking, or pressure animation.
