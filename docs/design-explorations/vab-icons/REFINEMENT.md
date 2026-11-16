# VAB UI refinement trial — 29 October 2026

Source: [Anthropic frontend-design skill](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md).
Applied as design guidance for this trial; no global skill installation or new runtime dependency.

## Brief and design plan

Audience: VietABank staff using an internal assistant to find procedures, read supporting documents and work through cases. The primary job of the start screen is to help them start a useful question.

Keep the approved bank logo, V-Line icons, light/dark/system themes, one fixed greeting per login visit, account menu, and reversible 600 ms login/logout transitions.

Color foundations retain the approved light palette: canvas `#f2f6fc`, surface `#ffffff`, ink `#142b4d`, supporting text `#61718a`, action `#1756a9`, bank symbol `#ec2027`. Existing semantic dark tokens remain paired with them.

Type: local Segoe UI/system sans-serif, with 25–32 px start headings, 14–15 px working content, 13 px labels and 12 px supporting content. No remote font requests. The official logo wordmark is unchanged.

Layout: a 760 px left-aligned reading column, centered in the available workspace. Group the welcome, task grid and composer into one vertically balanced cluster. Once a conversation starts, return the composer to the bottom so the conversation can scroll independently.

Principles: bank identity provides the visual anchor; actions and source evidence carry the hierarchy; motion explains actions. Preserve approved navigation/drawer animations while reducing decorative float amplitude and ending it after one cycle.

## Review against the brief

The approved direction already establishes a bank-specific identity. Retain it rather than introducing a different typeface, accent palette or card system. The trial focuses on small supporting copy, mismatched welcome/composer widths and the large empty gap before the input. Keep the task grid because its four actions map directly to the assistant's work. Following user review, restore the approved task hover lift of 3 px, icon nudge of 2 px and press feedback; retain staggered task entry and reduced-motion support. Decorative background movement remains restrained.

## Reproduction

`login-centered.html` remains the approved baseline. `login-refined.html` is generated from it, loading the same local behavior and the additional `refined-preview.css`. Rebuild after baseline changes:

```powershell
node docs/design-explorations/vab-icons/build-refined-preview.mjs
```

The trial runs entirely from disk with dummy data. No application source, auth endpoints, package files or installed skills are changed. Animate UI remains a potential React implementation choice for the later integration phase.

User follow-up: remove decorative diagonal arrows from workspace rows and the baseline comparison link in this variant. Rows remain clickable; action icons such as send and sidebar collapse are retained.

Composer follow-up: remove the redundant supporting tagline and reduce the default composer height from about 130 px to 102 px, using a one-row textarea and tighter padding. Preserve the 40 px send control, shared column width, keyboard submission and multiline input.

## Admin design brief

Audience: internal administrators assigning access, reviewing temporary delegations and checking document policies. Seven existing areas remain: overview, organization, users, delegations, policies, restricted groups and access simulation. The sample supports the existing scope (organization viewing and group membership editing, not unsupported organization/group-definition CRUD).

Use the existing six bank color foundations above and their dark pairs. Type: 28–30 px page titles, 18 px section headings, 14 px table values, 12–13 px metadata/labels. Layout: shared navy sidebar, a 1120 px workspace, compact local navigation and a wide central data surface; edit in a 520 px right drawer to keep the underlying context visible. Mobile tabs scroll horizontally, data tables scroll inside their own region and forms fit the viewport. Use a four-cell metric strip rather than a wall of identical dashboard cards; highlight the review queue and meaningful access states. Keep color paired with words/icons.

Review: the important admin task is understanding the impact of an access change. Show explicit document scope, sensitivity and restricted membership rather than technical phase/version labels. Preserve the bank logo, task animations, compact composer and reversible scenes. All admin actions are in-memory design demonstrations and must be labeled as sample data; the simulator is illustrative and does not assert parity with the real authorization engine. No production permissions, accounts or APIs are changed. Respect reduced motion and native dialog focus/keyboard behavior.
