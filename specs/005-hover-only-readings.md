# 005 — Optional hover-only furigana

Status: done
Phase: 2

> Historical snapshot: this spec records hover-only as originally implemented with an off-by-default setting. The current default is on, and spec 007 made Ygana rubies always focusable; see the notes in the acceptance criteria and the current reference docs. Spec 009 moved `test/test.html` to `fixtures/test.html`.

## Problem / user story

As a Japanese learner reading busy pages, I want an optional mode that hides Ygana furigana until I hover or focus a kanji annotation, so I can look up a reading when needed without keeping readings visible everywhere.

## Acceptance criteria

- [x] Given no saved hover-only setting, when Ygana renders furigana, then readings are hidden until hover or keyboard focus by default; a missing or invalid stored value falls back to on. (Default changed from off to on on 2026-12-29; the manual verification notes below record the original off-default behavior.)
- [x] Given a loaded extension, when the options page is opened, then it provides a labelled control to enable or disable hover-only readings, initializes it from stored settings, and saves changes automatically to `browser.storage.local`.
- [x] Given hover-only mode is enabled, when a page displays Ygana furigana, then `<rt>` readings are visually hidden by default and become visible while the annotated kanji/`<ruby>` is hovered or receives keyboard focus; leaving hover/focus hides them again without changing base text or causing duplicate annotations.
- [x] Given hover-only mode is enabled, when a Ygana annotation is focused with the keyboard, then keyboard focus can reach it and reveal its reading; enabling/disabling the mode never changes site-provided `<ruby>` elements. Superseded by spec 007: Ygana-owned rubies are always focusable with `tabindex="0"` in both modes, so hover-only toggles only the root class and does not add or remove focus affordances.
- [x] Given a page is open, when hover-only mode is toggled in the options page, then all open tabs update immediately without reloading, existing and dynamically added annotations follow the new mode, and color/reading-script options continue to work together with it.
- [x] Given the setting was saved, when the page reloads or Firefox restarts, then the options page and page rendering reflect the stored mode; disabling it restores always-visible readings without changing Ygana focusability (per spec 007, Ygana rubies remain focusable in either mode).
- [x] Given the implementation is reviewed, then the options page, README, how-to guide, reference, and architecture explanation describe the mode, default, storage field, keyboard behavior, and live updates.

## Out of scope

- Per-site hover-only overrides
- Dictionary lookup, tooltips, definitions, or meaning panels
- Hover delay, animation, tap-only/touch-specific behavior, or changing reading colors/size
- Popup UI or toolbar behavior changes
- Chrome support

## Verification

- Automated: `npm run check`; unit tests for default/validation/storage of `hoverOnly`, options checkbox initialization and auto-save, CSS/attribute application for hidden vs visible readings, keyboard focusability of Ygana annotations (always focusable per spec 007), live open-tab updates, interaction with reading script/color, and preservation of site-provided ruby. Build confirms options page and manifest wiring.
- Manual Firefox: load the built extension and open its options page; on `test/test.html` verify readings are visible by default, enable hover-only and confirm readings hide, hover reveals, Tab focus reaches Ygana annotations and reveals readings, focus/hover leaving hides them, dynamic button annotations follow the mode, existing site `<ruby>` remains untouched/unchanged, color and script options still work, reload and Firefox restart persist the mode, and disabling restores always-visible readings (focusability was later changed by spec 007 so Ygana rubies stay focusable in both modes). Completed on 2026-12-29 in Firefox 162.0.2 (Linux 7.3.6, non-headless) using `npm run serve` and the built MV3 extension loaded as a temporary add-on via `web-ext run`, driven through Marionette: 71/71 checks passed. Verified default always-visible readings (15 annotations, no class/tabindex), labelled Reading visibility checkbox initialized off and auto-saved `hoverOnly: true` to `browser.storage.local`, live open-tab update without reload (class, 15/15 `tabindex="0"`, 15/15 hidden), hover reveal/hide on static and dynamic annotations, Tab focus reaching and revealing each Ygana annotation in turn and leaving to hide readings, dynamic button annotations receiving focusability and hidden state, site-provided `<ruby>` untouched with visible reading and no tabindex throughout, simultaneous light color and katakana changes applying live with hover-only still active, reload persistence (page and options), graceful quit and Firefox restart on the same profile keeping `hoverOnly` and katakana in storage and rendering, disabling via options restoring all readings visible without reload (focusability was also removed at the time of spec 005; spec 007 later made Ygana rubies always focusable with `tabindex="0"`, superseding that detail), and invalid stored `hoverOnly` falling back to off live and unchecked in options.

## Docs impact

- Tutorial: none
- How-to: create `docs/how-to/hide-readings-until-hover.md`
- Reference: update `docs/reference/toolbar-and-storage.md` for the options control, `hoverOnly` storage field, default, and focus behavior
- Explanation: update `docs/explanation/architecture-and-privacy.md` for hover-only display/focus behavior; update `docs/README.md`, `README.md`, and `AGENTS.md` as needed
