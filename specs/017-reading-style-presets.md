# 017 — Compact, comfortable, and large reading style presets

Status: done
Phase: 1 — Verify in Firefox and tune rendering

## Problem / user story

As a Ygana user, I want a small choice of reading sizes and spacing rather than one fixed style, so that I can keep furigana discreet on dense pages or make it larger and easier to scan without changing colors, scripts, or the page's own typography.

## Proposed presets

| Preset      | Font size | Weight | Horizontal padding | Radius | Bottom clearance |
| ----------- | --------- | ------ | ------------------ | ------ | ---------------- |
| Compact     | `0.55em`  | `500`  | `0.14em`           | `2px`  | `0.22em`         |
| Comfortable | `0.62em`  | `600`  | `0.22em`           | `3px`  | `0.32em`         |
| Large       | `0.72em`  | `700`  | `0.30em`           | `4px`  | `0.42em`         |

Comfortable is the default and keeps the current tuned values. These values are proposals; adjust them before implementation if needed.

## Acceptance criteria

- [x] `AppearanceSettings` gains `readingStyle: "compact" | "comfortable" | "large"`, defaulting to `comfortable`. Missing or invalid stored values fall back to `comfortable`; valid existing `version: 2` appearance settings keep their saved values, so the storage version stays `2` and no migration is required.
- [x] The preset values live in pure core logic and are exposed to the page through CSS custom properties on `document.documentElement` (`--ygana-reading-size`, `--ygana-reading-weight`, `--ygana-reading-padding-inline`, `--ygana-reading-radius`, `--ygana-reading-clearance`). `src/styles/content.css` reads those variables with the comfortable values as fallbacks; all other protected `rt` layout properties, theme colors/backing, reading script, hover-only visibility, and tooltip behavior stay unchanged.
- [x] Open tabs update the reading style immediately when the setting changes through storage, without reloading or re-annotating, and hidden hover-only readings still reserve layout space without hover/focus shifts.
- [x] The options page and popup Visual tab include a keyboard-accessible **Reading style** segmented control with Compact, Comfortable, and Large choices, an explanatory hint, and the shared preview. Changing the choice updates the preview immediately, saves through the appearance store, survives reload, participates in reset/rollback, and restores Comfortable on **Reset to defaults** / **Reset appearance**.
- [x] The preview uses the same CSS variables and preset values as on-page readings, so its proportions match the selected style. The three-option segmented layout remains legible and unclipped in both surfaces.
- [x] Unit tests cover preset defaults/normalization, preset values, form read/fill/save/reset behavior, preview variable updates, and popup controls. Firefox e2e covers the three options in both surfaces, default Comfortable, live computed style changes, storage persistence/reload, reset, and existing theme, hover-only, script, tooltip, and exclusion checks.
- [x] Documentation records the three presets, their values, the new storage field/default, the CSS variables, and the preview/live-update behavior.

## Out of scope

- User-defined sliders or arbitrary font sizes, per-site reading styles, or per-preset colors.
- Changing the default colors, opaque backing, reading script, tooltip surface, or line spacing of unannotated blocks.
- Vertical-writing layout, Chrome support, and performance work.

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Manual Firefox: `task serve` + `task dev`, then check `fixtures/test.html` (including the busy-background and tight-line samples) and a real GitHub Japanese README in light and dark themes across Compact, Comfortable, and Large; confirm readability, no clipping/overflow, preview parity, hover-only stability, and unchanged tooltip/exclusion behavior.

Manual result: confirmed in headless Firefox against the fixture and `github.com/nanaism/yomiyasu` across all three presets in light and dark appearance; options/popup segmented controls fit without clipping, preview matches on-page values, reset restores Comfortable/Light, and no horizontal overflow or console errors occurred.

## Docs impact

- Tutorial: none.
- How-to: add `docs/how-to/change-reading-style.md` and link it from `docs/README.md`; update `docs/how-to/change-furigana-color.md` if reset/controls wording needs the new setting.
- Reference: update appearance defaults/schema/CSS variables and live-update notes in `docs/reference/toolbar-and-storage.md` and `README.md`.
- Explanation: update the appearance flow in `docs/explanation/architecture-and-privacy.md` to describe presets and CSS variable propagation.
