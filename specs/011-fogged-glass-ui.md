# 011 — Fogged Glass popup and options UI

Status: done
Phase: 2 — Controls, options, and hover

## Problem / user story

As a Ygana user, I want the popup and options page to share a calm, readable visual language that exposes every current control—including per-site on/off, theme, colours, readings, visibility, kanji entries, and the planned flashcard area—so I can change settings from the toolbar without losing reading comfort or accessibility.

## Acceptance criteria

- [x] Clicking the toolbar button opens a 360px popup with `On/Off`, `Visual`, and `Flashcards` tabs; the `On/Off` tab shows the current hostname, toggles the site, updates other open tabs for the same host, and links to the full options page.
- [x] The `Visual` tab edits theme (explicit Light/Dark), light/dark furigana colours, reading script, hover-only readings, individual-kanji entries, live preview, and reset-to-defaults; it reflects saved changes and handles load/save errors with a retry path.
- [x] The `Flashcards` tab clearly states that flashcards are planned and does not expose fake controls.
- [x] The options page uses the same Fogged Glass shell and grouped controls, with keyboard-accessible navigation, visible focus, reduced-motion support, and a no-blank-page error/fallback path if theme initialisation fails.
- [x] On-page furigana and dictionary tooltip follow the selected light/dark theme with high-contrast opaque reading surfaces matching the content preview; theme changes update open tabs without reloading.
- [x] Fogged Glass visual language is shared through tokens: fog-grey light and night-teal dark surfaces, translucent blurred chrome with droplet texture, opaque content cards, condensation-clearing and sheen/ripple movement, and no remote assets or new dependencies.
- [x] Existing annotation, exclusion, hover-only, reading-script, colour, and dictionary invariants remain intact; popup/options verifiers and Firefox e2e scenarios cover the new surfaces.
- [x] Documentation is reconciled with shipped behaviour: no remaining claims that Ygana has no popup, no `auto` theme, or old white/black backing; settings reference, how-to guides, README, explanation, `DESIGN.md`, `PRODUCT.md`, and `.impeccable/design.json` match the code.
- [x] `specs/README.md` and the Phase 2 `PLAN.md` item link this spec and are updated to completed when the work lands.

## Out of scope

- Global master toggle, keyboard shortcuts, temporary reveal-all mode, and per-site appearance profiles.
- Functional flashcards or vocabulary collections; only the honest planned-state placeholder is included.
- Chrome support, remote fonts/images/scripts, and new runtime or build dependencies.

## Verification

- Automated: `npm run check` (typecheck, tests, build, lint; one expected `DANGEROUS_EVAL` warning from the bundled kuromoji dependency is allowed).
- Automated: `npm run e2e` (real headless Firefox smoke test, including options/popup surfaces where covered).
- Manual Firefox: `task serve` + `task dev`, then check `fixtures/test.html` and real-site SPA navigation in light and dark themes; verify popup tabs, site toggle propagating across two tabs, reading comfort/contrast, tooltip appearance, focus states, reduced motion, and error/retry behaviour.
- Completed manual Firefox on 2026-12-30 in Firefox 162.0.2 (Linux, headed on virtual display Xvfb `:99`) using the built MV3 extension loaded as a temporary add-on, the fixture server at `http://localhost:8765/test.html`, and GitHub real-site SPA navigation (`EbookFoundation/free-programming-books` → `books/free-programming-books-ja.md`), driven via Marionette with screenshots of each state captured and inspected: verified fixture hover-only hidden/visible readings, live light/dark updates without reload, readable tooltip contrast and viewport-contained placement including near-bottom; options light/dark shell, preview colours, focus-visible outlines, reduced-motion transitions, load error/retry, and no-blank fallback; 360px popup On/Off, Visual, and planned Flashcards tabs with correct moving indicator, light/dark contrast, focus-visible, site load and save error/retry states, and unsupported-page notice; same-host two-tab site toggle cleared and restored annotations in both tabs; GitHub SPA navigation stayed annotated in light and dark themes with tooltips readable inside the viewport.

## Docs impact

- Tutorial: none.
- How-to: reconcile `docs/how-to/change-furigana-color.md`, `docs/how-to/hide-readings-until-hover.md`, and `docs/how-to/disable-a-site.md` with popup/options and explicit Light/Dark behaviour.
- Reference: update `docs/reference/toolbar-and-storage.md` for the popup, explicit theme values, storage shape/defaults, and tooltip/furigana surfaces; keep README/architecture docs consistent.
- Explanation: update `docs/explanation/architecture-and-privacy.md` for theme application and no remote assets.
- Design bookkeeping: commit `DESIGN.md`, `PRODUCT.md`, `.impeccable/design.json`, and the surface brief.
