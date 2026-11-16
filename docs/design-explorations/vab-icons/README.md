# VAB AI — Icon exploration

Three original SVG directions for the same four business tasks and the assistant mark:

- **A / V-Line:** angular outlines with a restrained V detail. Recommended starting point for operational controls.
- **B / V-Soft:** rounded outlines and soft duotone surfaces. Intended for welcome and discovery areas.
- **C / V-Fold:** solid shapes and folded V accents. Intended for the assistant mark and larger identity moments.

Open `index.html` to compare all three directions and switch the icons in the illustrative workspace. The workspace uses sample content; its controls only switch design direction and do not perform business actions.

## Selected direction and motion preview

The user selected **A / V-Line**. Open `motion-preview.html` for the next isolated design study. It demonstrates short directional page transitions, a sliding navigation marker, sidebar collapse, staggered task entry, task hover, sample-answer entry, an accessible source dialog and sliding source tabs. The motion timings are 240 ms for pages, 320 ms for drawer opening, 200 ms for drawer closing, 160 ms for hover and 40 ms stagger spacing. No task runs a real document or AI workflow.

The preview follows the OS reduced-motion preference and provides an additional reduction toggle. Native dialog behavior supports Escape, focus containment and focus restoration; tabs support arrow keys, Home and End. The sample content is explicitly marked as illustrative.

## Centered login design

The user rejected the split-screen login layout and requested a centered form with static/animated imagery while preserving the bank logo. `login-centered.html` is the resulting independent prototype: one centered login panel, V-Line background geometry, two slowly floating decorative elements, light/dark/system themes and a pause control for ambient motion. The exact original `public/brand/vietabank-logo.png` is copied without modification to `assets/vietabank-logo.png`; its SHA-256 is checked by the preview QA script. The updated display removes the blue rectangle and renders the original red symbol with a theme-aware VIETABANK wordmark. It uses source-backed SVG alpha masks, with the original PNG bytes embedded verbatim, rather than redrawing letters or the symbol. Run `node docs/design-explorations/vab-icons/build-bank-logo-mask.mjs` to regenerate the stencil and the inline lockup. The generated SVG must remain inline in the HTML so it works when the preview is opened directly from disk.

On each page visit, one greeting is selected from a small pool appropriate to the current Vietnam day period and weekday, then remains fixed for that visit. The greeting does not rotate and has no pause button. Reloading or reopening the login page makes a new selection based on that moment. Date and day period use `Asia/Ho_Chi_Minh` explicitly. The date remains readable at 13 px and updates independently once a minute. Greeting height follows the selected phrase naturally. Empty validation/feedback regions collapse, and the help action sits beside the password label to keep the default form compact. Actual errors appear inline only when needed. Run `node docs/design-explorations/vab-icons/check-login-greetings.mjs` for clock-driven checks covering an overseas browser timezone, fixed copy across time changes, new selections after reload, day rollover, theme colors, zero-alpha background samples and stable mobile layout. Results are saved to `login-greeting-checks.json`.

The logo filters include a low-alpha cleanup step to eliminate a faint rectangular color residue on some browser renderers. The original logo PNG remains untouched. The alpha check rasterizes a clone of the rendered source-backed SVG in memory for inspection and verifies that points outside the symbol are fully transparent while the symbol's solid red core stays opaque.

## Successful-login transition

The successful simulated login now pushes the entire login screen left while a chat screen enters simultaneously from the right, over 600 ms with a shared easing curve. Use **Thử chuyển cảnh →** in the bottom review toolbar to populate synthetic input and run the success path, or select **Thành công** and submit valid dummy input manually. Invalid-input and connection-error outcomes keep the login screen in place. **Đặt lại** returns to the login preview and cancels pending authentication or scene animations.

The chat screen keeps the current light/dark/system selection. After arrival, the outgoing login is hidden and inert, the password is cleared, and focus moves to the chat heading. Its interactive preview now includes navigation, quick task suggestions, synthetic exchanges, citations, new conversations and in-memory history. All data is synthetic; no actual application routes, authentication or chat APIs are invoked. Reduced motion skips the slide, and enabling it mid-transition safely finishes both animations. The two logo instances use distinct SVG identifiers.

## Chat redesign and reverse logout

The integrated chat preview is styled by `chat-preview.css` and controlled by `chat-preview.js`, both local files loaded by `login-centered.html`. **Cài đặt** and **Đăng xuất** are now grouped in an account menu opened by the **AN avatar** at the bottom of the sidebar. The whole profile row is clickable, including when the sidebar is collapsed. The popup is positioned outside the sidebar to avoid clipping. On mobile, the AN avatar appears at the upper right, with the same account menu. The menu supports outside-click dismissal, Escape, arrow keys, Home/End and Tab, and returns focus to the avatar when appropriate. Settings opens a right-side drawer with light/dark/system theme selection and a persisted reduced-motion preference. Logout reverses the scene transition: chat moves right and login enters from the left over 600 ms, clearing the sample password and conversation state while preserving theme. The login greeting is freshly selected for the next visit. The bottom **Đặt lại** control remains an immediate design-review reset.

Approved motion is included in the integrated preview: 240 ms directional page entry and a sliding navigation marker; 320 ms sidebar collapse, mobile menu and right-side drawers; task entry staggered by 40 ms; 160 ms hover feedback; 240 ms sample-answer entry; source tabs with a sliding underline. The source and settings dialogs support Escape and restore focus. The mobile menu has a backdrop, focus containment and focus transfer to the selected page. Knowledge search filters three sample documents; cases show sample cards; history and recent items reflect sample exchanges from the current preview session. Pending sample replies are canceled on new conversation and logout.

Run `node docs/design-explorations/vab-icons/check-chat-redesign.mjs` for the integrated chat checks, covering account-menu actions and keyboard navigation, collapsed-sidebar popup bounds, task hover, navigation, filtering, source tabs, focus restoration, sidebar collapse, sample history, reverse logout direction/seam, mobile menu, reduced motion and external-request absence. Results are in `chat-redesign-checks.json`; screenshots include `chat-account-menu-collapsed.png`, `chat-account-menu-mobile.png`, `chat-redesigned-desktop.png`, `chat-redesigned-mobile.png`, `chat-redesigned-settings.png`, `chat-redesigned-source.png` and `chat-logout-mid.png`. Existing login, greeting and transition checks also remain available.

Run `node docs/design-explorations/vab-icons/check-login-transition.mjs` for direction/seam verification, theme/focus carryover, desktop/mobile sizing, cancellation and reduced-motion checks. Results are saved to `login-transition-checks.json`, with `login-to-chat-mid.png`, `chat-after-login-desktop.png` and `chat-after-login-mobile.png` as visual references.

The theme is applied before first paint and follows live OS changes when System is selected. The theme and ambient-motion preference use isolated design-preview local-storage keys. No credentials are stored and no authentication API is called. The bottom review toolbar allows synthetic invalid-login, connection-error and success outcomes. Use only dummy input in this prototype; its controls are for design review. Blank-field/email/password checks, password visibility, a pending state and a help dialog are interactive. Motion follows the OS reduced-motion preference. The actual login route and authentication implementation remain untouched.

Run `node docs/design-explorations/vab-icons/check-login-preview.mjs` for browser checks. Outputs include `login-checks.json`, `login-centered-light.png`, `login-centered-dark.png` and mobile light/dark screenshots. Validation covers both themes at 1440, 1024, 768, 390 and 320 px, live system theme, preference persistence, reduced motion, form states and the unchanged bank logo.

The built-in imagegen tool was tried for background extraction; that output was discarded because the wordmark edges were not clean enough. The accepted rendering uses the original raster as a deterministic frontend SVG stencil. The attempted prompt was: "Use case: background-extraction. Edit target: the supplied existing VietABank bank logo. Remove ONLY the flat navy blue background, including the navy blue gaps between symbol pieces and around/between the VIETABANK letters, and replace it with true alpha transparency. Keep the exact original red three-piece symbol and the exact white uppercase wordmark VIETABANK. Preserve the original geometry, typography, kerning, relative sizes, positions and full 1:1 square composition, with no new foreground content. This is precise background removal of an established logo, not logo redesign. No shadows, gradients, borders, glow, checkerboard pixels or extra decoration. Keep the original red and white foreground colors; the original complete mark and wordmark must remain intact and sharp."

`assets/` contains 15 individually labeled SVG files. Each uses a 32 × 34 viewBox and supports custom properties for ink, accent, wash, paper and fold colors. The preview includes 16, 20, 24 and 32 px specimens and a navy background check. Small variants may need optical adjustments after a direction is selected.

These are project identity explorations, not official bank brand assets or a replacement for the bank logo. No integration has been made into `src/`, public assets, package files, configuration or backend logic. The preview does not load fonts, libraries or data from a network and can open directly from disk.

To regenerate the HTML and SVGs, run from the repository root:

```powershell
node docs/design-explorations/vab-icons/build-preview.mjs
```

Direction A is selected. Final small-size variants, production component states and integration into the application remain a later step.

Optional local preview server (loopback only, port 3876, independent of the application server):

```powershell
node docs/design-explorations/vab-icons/serve-preview.mjs
```

Browser QA, using locally installed Chrome and the project's existing Playwright dependency:

```powershell
node docs/design-explorations/vab-icons/check-preview.mjs
node docs/design-explorations/vab-icons/check-motion-preview.mjs
```

The check records direction switching, keyboard selection, browser exceptions, network requests and horizontal overflow at 1440, 1024, 768, 390 and 320 px. Its screenshots are `preview-desktop.png` and `preview-mobile.png`; results are recorded in `preview-checks.json`.

The motion check additionally covers drawer Escape and focus restoration, source-tab keyboard navigation, manual and live OS reduced-motion preferences, all three sample screens and the drawer at 1440, 1024, 768, 760, 390 and 320 px. Screenshots are `motion-desktop.png` and `motion-mobile.png`, with results in `motion-checks.json`.

## Optional frontend-design refinement trial

`login-refined.html` is a separate comparison variant; `login-centered.html` remains the approved baseline. It uses the existing behavior plus `refined-preview.css`: supporting text is at least 12 px across the main product content, welcome/tasks/composer share one 760 px column, and the initial composer sits directly below the tasks. After the first message it returns to the bottom. Short screens keep the task region scrollable and the composer reachable. Background floats have smaller travel and stop after one cycle; navigation, drawers, theme modes and both login/logout directions remain available. The bank logo and V-Line icons are unchanged.

The design brief, token choices and source skill are documented in `REFINEMENT.md`. No runtime library or global skill installation is needed for this HTML trial. Rebuild and verify with:

```powershell
node docs/design-explorations/vab-icons/build-refined-preview.mjs
node docs/design-explorations/vab-icons/check-chat-redesign.mjs --refined
node docs/design-explorations/vab-icons/check-refined-layout.mjs
```

The first check writes `refined-chat-redesign-checks.json` and prefixed interaction screenshots. The second checks both themes at 1440, 1024, 768, 390 and 320 px, plus a short 320x568 viewport, and writes `refined-layout-checks.json`. Settled screenshots include `refined-chat-light.png`, `refined-chat-dark.png`, mobile variants and matching login views. The bottom toolbar in the trial links back to the approved baseline.

## Admin workspace design

The refined variant now includes a **Quản trị** sidebar item and a bottom **Xem quản trị** shortcut. The shortcut runs the sample successful-login transition and opens admin directly. Seven local tabs cover overview, organization, users, delegations, document policies, restricted groups and an illustrative access simulator. `admin-preview.css` and `admin-preview.js` contain the implementation. The shared chat script exposes a workspace-change event; the approved baseline has no admin navigation and keeps its existing appearance.

Overview prioritizes pending delegation requests and a compact four-value metric strip. Organization has collapsible branches and unit details. User and policy tables provide text/filter controls and right-side edit drawers. Delegations support sample creation, approval, rejection and revocation, including invalid recipient/time checks and decision notes. Group membership edits update counts. All edits are in memory and feed the illustrative simulator; logout clears them. No network calls, actual account mutations or production authorization logic are involved. The simulator explicitly covers only its four displayed sample conditions and does not model the real authorization engine or delegated access. UI labels are in Vietnamese and sample data remains visibly identified.

The admin tabs support arrows/Home/End, dialogs support Escape and focus restoration, theme settings remain shared with login/chat, and motion respects device/user reduction. Wide tables scroll inside their region at narrow widths. Organization/group-definition CRUD and a system configuration page were not invented beyond the application's existing scope.

```powershell
node docs/design-explorations/vab-icons/check-admin-preview.mjs
```

Results: `admin-preview-checks.json`. Verification covers all seven screens, CRUD-like sample interactions within the stated scope, allow/deny examples and state updates, keyboard/focus, both themes, 768/390/320 px layouts, dialog/save reachability, sample reset on logout, no external requests and no browser errors. Screenshots use `admin-*.png` names, including `admin-overview-light.png`, `admin-overview-dark.png`, `admin-users-light.png`, `admin-user-drawer-light.png` and mobile views.
