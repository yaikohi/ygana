# 005 — Optional hover-only furigana

Status: ready
Phase: 2

## Problem / user story

As a Japanese learner reading busy pages, I want an optional mode that hides Ygana furigana until I hover or focus a kanji annotation, so I can look up a reading when needed without keeping readings visible everywhere.

## Acceptance criteria

- [ ] Given no saved hover-only setting, when Ygana renders furigana, then readings are always visible as before; a missing or invalid stored value falls back to off.
- [ ] Given a loaded extension, when the options page is opened, then it provides a labelled control to enable or disable hover-only readings, initializes it from stored settings, and saves changes automatically to `browser.storage.local`.
- [ ] Given hover-only mode is enabled, when a page displays Ygana furigana, then `<rt>` readings are visually hidden by default and become visible while the annotated kanji/`<ruby>` is hovered or receives keyboard focus; leaving hover/focus hides them again without changing base text or causing duplicate annotations.
- [ ] Given hover-only mode is enabled, when a Ygana annotation is focused with the keyboard, then keyboard focus can reach it and reveal its reading; enabling/disabling the mode adds/removes only Ygana-owned focus affordances and never changes site-provided `<ruby>` elements.
- [ ] Given a page is open, when hover-only mode is toggled in the options page, then all open tabs update immediately without reloading, existing and dynamically added annotations follow the new mode, and color/reading-script options continue to work together with it.
- [ ] Given the setting was saved, when the page reloads or Firefox restarts, then the options page and page rendering reflect the stored mode; disabling it restores always-visible readings and leaves no leftover focus attributes on Ygana annotations.
- [ ] Given the implementation is reviewed, then the options page, README, how-to guide, reference, and architecture explanation describe the mode, default, storage field, keyboard behavior, and live updates.

## Out of scope

- Per-site hover-only overrides
- Dictionary lookup, tooltips, definitions, or meaning panels
- Hover delay, animation, tap-only/touch-specific behavior, or changing reading colors/size
- Popup UI or toolbar behavior changes
- Chrome support

## Verification

- Automated: `npm run check`; unit tests for default/validation/storage of `hoverOnly`, options checkbox initialization and auto-save, CSS/attribute application for hidden vs visible readings, keyboard focusability cleanup, live open-tab updates, interaction with reading script/color, and preservation of site-provided ruby. Build confirms options page and manifest wiring.
- Manual Firefox: load the built extension and open its options page; on `test/test.html` verify readings are visible by default, enable hover-only and confirm readings hide, hover reveals, Tab focus reaches Ygana annotations and reveals readings, focus/hover leaving hides them, dynamic button annotations follow the mode, existing site `<ruby>` remains untouched/unchanged, color and script options still work, reload and Firefox restart persist the mode, and disabling restores always-visible readings with no leftover focus attributes.

## Docs impact

- Tutorial: none
- How-to: create `docs/how-to/hide-readings-until-hover.md`
- Reference: update `docs/reference/toolbar-and-storage.md` for the options control, `hoverOnly` storage field, default, and focus behavior
- Explanation: update `docs/explanation/architecture-and-privacy.md` for hover-only display/focus behavior; update `docs/README.md`, `README.md`, and `AGENTS.md` as needed
