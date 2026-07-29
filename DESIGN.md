---
name: Lalab
description: A private correspondence desk for two partners.
---

# Design System: Lalab

## Overview

**Creative North Star: "The Correspondence Desk"**

Lalab behaves like a private desk where two people leave useful notes, unfold shared plans, and
keep some pages sealed. Its identity comes from full-width letter sheets, offset paper layers,
restrained postmarks, folded corners, address lines, and envelope states—not from a dashboard of
interchangeable pastel cards.

The system is expressive at meaningful transitions and quiet during routine operation.
Platform-native navigation, controls, safe areas, back behavior, and accessibility remain
authoritative. Correspondence is the material language around the task, never friction placed in
front of it.

Key characteristics:

- Pink-led and neutral-supported, intimate without becoming childish.
- Broad paper fields and trays rather than repeated floating cards.
- A visible shared/private distinction expressed through labels, icons, and sealed states.
- One authored fold/open reveal moment; ordinary state changes use native motion.
- Original geometric Lalab mark built from two offset folded sheets.

## Colors

Neutral surfaces own most of each screen. A dimensional rose family marks actions, selections,
shared correspondence, and the Lalab identity. Pink may own a meaningful paper field, seal, or
action; it is not scattered across unrelated icons. Success, warning, and error colors leave the
pink family only when their established meaning and contrast require it.

| Role | Light | Dark | Use |
|---|---|---|---|
| Primary | `#A62F58` | `#EE9AB2` | Primary actions, shared seals, active navigation |
| Background | `#F3EFEE` | `#171315` | Desk ground |
| Paper | `#FFFDFC` | `#211B1E` | Letters, rows, input surfaces |
| Tray | `#E6DEDB` | `#352D30` | Correspondence tray and segmented control ground |
| Primary text | `#211A1D` | `#FFF7F8` | Body and headings |
| Secondary text | `#6F6267` | `#D1C3C7` | Metadata and supporting copy |
| Success | `#2E7458` | `#7BC5A2` | Completed state only |
| Warning | `#96601C` | `#E5B56B` | Safety and attention states |
| Error | `#B3261E` | `#FFB4AB` | Destructive and validation states |

## Typography

Native system typography carries the product: San Francisco on Apple platforms and
Roboto/Material roles on Android. The Lalab wordmark supplies brand character without replacing
Dynamic Type or scalable system text.

Hierarchy is strong but compact. Large native titles name top-level areas, body text reads like
plain correspondence, and metadata resembles a restrained postmark through weight, size, and
spacing rather than decorative type.

**Native Reading Rule:** never trade text scaling, legibility, or semantic roles for a stationery
effect.

## Layout

Top-level screens use platform navigation titles and scrollable content with automatic insets.
The spatial grammar alternates between one dominant letter sheet, compact correspondence trays,
and native grouped rows.

On compact phones, content is single-column with 16 points of horizontal breathing room. On wider
screens, reading width is capped at 760 points. The implementation uses a four-point spacing
foundation, 32-point grouping gaps, and a 120-point scroll tail so content clears the Android FAB
and native tab bar.

## Elevation and shapes

Depth comes from offset paper layers, tonal separation, and one low ambient shadow. Resting
controls and settings rows remain flat. Letter sheets use gently continuous corners; capsules are
reserved for filters, status, and segmented choices.

Use opaque paper and ink materials. Blur belongs only to native navigation or privacy-cover
behavior, never decorative glassmorphism.

The Lalab mark is two offset folded sheets that form a subtle paired “L” gesture. It remains
legible as a one-color template icon and at notification size.

## Implemented components

- `Postmark`: date orientation without becoming a badge or score.
- `OpenLetter`: the single focal action on Today, with one folded corner and offset envelope.
- `CorrespondenceTray` and `TrayRow`: upcoming plan, promise, and remembered-detail rows.
- `PaperRow`: native-feeling list row used across Notes, Plans, Reflect, and Us.
- `VisibilitySelector`: immediately visible Shared/Private radio group; never color-only.
- `Envelope`: sealed and opened weekly check-in states.
- `StatusChip`: compact sync, privacy, or completion metadata only.
- `ComposeHeaderButton` / `ComposeFab`: platform-specific creation entry points.

## Motion and accessibility

Meaningful fold/open transitions may animate once in a native build. Reduce Motion replaces them
with a crossfade or immediate change. The MVP deliberately uses immediate state changes until
native motion can be verified on both physical platforms.

Controls are at least 44 points on iOS and 48 dp on Android where platform-specific sizing applies.
Text uses system faces and scales. Privacy states include explicit labels and icons. Backgrounding
is covered by the privacy gate, and optional device authentication can be enabled from Us.

## Do and do not

Do:

- Make the current task and privacy destination understandable without relying on color.
- Use one dominant correspondence object when a screen needs a focal moment.
- Preserve native sheets, pickers, tab bars, back gestures, text scaling, and platform feedback.
- Use realistic relationship content without inventing commercial claims.

Do not:

- Recreate the reference sheet’s rainbow card stack, hands-and-heart icon, or illustrated couple.
- Nest cards or wrap every row in a rounded rectangle.
- Use wax-seal ornament, handwriting fonts, paper grain, or postal decoration so heavily that
  capture becomes ceremonial.
- Use pink as the only signal for privacy, validation, completion, or danger.
- Introduce relationship scores, progress rings, streaks, or gamified celebration.
