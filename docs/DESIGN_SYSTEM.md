# Design system

The palette is VietABank-inspired for this product and is not represented as an official brand
specification. Tokens are defined in `src/app/globals.css` and include navy `#102D5C`, blue
`#1756A9`, digital blue `#2588E8`, AI cyan `#38C6F4`, brand red `#EC2938`, coral `#FF5964`, and
dedicated success/warning/error colors. Brand red is an identity accent, not the generic error color.

## Phase 4.5 visual language

The primary AI gradient is navy → blue → digital blue → cyan. The signature gradient adds a
restrained red endpoint. Angular cuts, diagonals, and abstract V/A ribbons create identity without
repeated logos. The AI orb uses this ribbon language as a small product signature; state changes are
communicated by its accessible label as well as motion and color.

The shell uses a deep-navy navigation rail, a quiet top bar, a pale gridded workspace, and a white
context rail. Content is organized with two shared primitives:

- `surface-card` for primary, elevated task areas with a soft shadow and generous radius.
- `surface-panel` for supporting controls and grouped information with a quieter border and shadow.

The radius scale is intentionally restrained: controls use the small/medium tokens, operational
cards use the large token, and only pills or avatars are fully rounded. Primary, secondary, and quiet
button classes define the action hierarchy and share hover, active, focus, disabled, and reduced-motion
behavior. Loading regions use the shared shimmer skeleton; unavailable states explain the next safe
action instead of relying on a spinner or an error code.

Typography uses a system-first Arial/Helvetica fallback so the build has no external font dependency.
Uppercase, tracked eyebrow labels identify the workspace; sentence-case headings and compact metadata
preserve scanning speed. Status pills always include text and, where useful, an icon—not color alone.
Focus rings remain visible against both light and navy surfaces.

## Motion and responsive behavior

Motion tokens live in `src/design-system/motion.ts`: micro interactions are 200ms, panels 380ms, and
entry motion 700ms. `appEntry`, `panelSlide`, and `listItem` are the canonical variants. Continuous
idle movement is limited to the AI orb and rotating greeting copy; `prefers-reduced-motion` makes both
static and disables decorative transitions and shimmer animation.

At desktop sizes, the navigation, task workspace, and context rail form a three-zone layout. On
smaller screens the navigation and context rail become drawers, cards stack, filters become full-width,
and dense tables retain their own bounded horizontal scroller instead of widening the page. The
verified 390px layouts have no document-level horizontal overflow. Touch actions remain at least 40px
high, modal/drawer dismiss controls are named, and the shell exposes a keyboard skip link.

## Product-specific patterns

- Home combines a time-aware Vietnamese greeting, quick destinations, security context, and the chat
  composer without turning the page into a generic dashboard.
- Chat answers separate assessment, ordered actions, warnings, missing information, escalation, and
  compact source chips. Processing copy reflects real pipeline states rather than simulated progress.
- Source viewing leads with exact version/provenance, explains why the excerpt matters, preserves
  surrounding context, and keeps the secure download action unambiguous.
- Cases pair semantic lifecycle badges with ownership, priority, linked conversations, citations,
  evidence, and an immutable event timeline. Documents retain a denser administration-oriented table.
- Knowledge search clearly distinguishes authorized scope, filters, current guidance, and privileged
  historical review without exposing restricted titles or counts.
