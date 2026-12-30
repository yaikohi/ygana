# 018 — Vertical-writing furigana placement

Status: done
Phase: 1 — Verify in Firefox and tune rendering

## Problem / user story

As a Ygana user reading vertical Japanese text, I want furigana to sit on the reading side of the base text with usable spacing in columns, so that readings stay legible in `writing-mode: vertical-rl` pages without overlapping neighbouring columns or breaking hover-only behavior.

## Acceptance criteria

- [x] Given a Ygana-annotated element inside a vertical writing context (`writing-mode: vertical-rl` or `vertical-lr`, including inherited or host-page overrides), its `<rt>` stays in native ruby flow on the over side of the base text with clearance along the block axis, so readings do not overlap the base glyphs or adjacent columns; horizontal writing keeps the current placement and spacing. Ygana follows the inherited/computed `writing-mode` and never sets `writing-mode` on its own `<ruby>` or `<rt>` elements.
- [x] Vertical placement is implemented in CSS only with logical properties (`margin-block`/`margin-inline`, `padding-block`/`padding-inline`) reusing the existing `--ygana-reading-clearance` and `--ygana-reading-padding-inline` variables, with no new CSS variables, storage fields, or preview changes; host physical `margin`/`padding` rules do not leak into the reading gap. Compact, Comfortable, and Large presets keep their existing font size, weight, radius, theme colors/backing, and horizontal padding/clearance values in horizontal text; in vertical text the same preset values apply in the corresponding logical directions.
- [x] Ygana protects only its own `<ruby>`/`<rt>` gap and relies on native ruby flow plus clearance; page line-height and column spacing stay untouched, and forcing page-level spacing changes for unusually tight host layouts is out of scope. Vertical and horizontal annotations can coexist on one page without leaking vertical spacing rules into horizontal text or vice versa; existing exclusions, site-provided ruby, nested ruby protection, and inline-boundary grouping remain unchanged.
- [x] Hover-only readings still reserve layout space in vertical text and reveal on hover or keyboard focus without shifting columns; the hover/focus dotted indicator remains visible, does not underline the reading, and causes no layout shift in either writing mode, without requiring a specific side.
- [x] Dictionary tooltips opened from vertical text keep the existing below-anchor/above-fallback placement, remain content-identical, viewport-clamped, non-intercepting, and hidden by Escape/blur/leave like horizontal tooltips.
- [x] Unit tests cover the writing-mode-aware protected ruby/reading declarations and preset values; Firefox e2e adds fixture cases for `vertical-rl`, `vertical-lr`, a mixed horizontal paragraph with an inline vertical span, busy-background, and hover-only content, plus excluded vertical content and site-provided `<ruby>` samples that remain untouched; verifies computed writing mode, actual geometry/non-overlap and clearance, preset application, hover-only and focus geometry before/after reveal with no shift, focus indicator, tooltip behavior, and no overflow; and asserts exact computed horizontal preset values/geometry so horizontal behavior does not regress.
- [x] Documentation records that vertical-writing pages are supported automatically, how preset clearance/padding follow the writing direction, and what remains out of scope; the reading-style preset table uses `Inline padding` and `Block-end clearance` labels, with a note that horizontal text maps these to left/right padding and bottom clearance.

## Out of scope

- Vertical layout for the options page, popup, preview, or dictionary tooltip contents, and vertical-aware dictionary tooltip anchoring.
- `sideways-rl` / `sideways-lr` writing modes.
- Changing host-page line-height, column spacing, or other page typography to compensate for unusually tight layouts.
- Special handling for `text-orientation` or `text-combine-upright` / tate-chu-yoko; Ygana inherits the page’s vertical typography and does not modify those properties.
- Per-site reading style, arbitrary CSS overrides from users, vertical-specific presets, Chrome support, or performance work.
- Changes to annotation/tokenization, dictionary data, storage schema, defaults, or reset behavior.

## Verification

- Automated: `task check`
- Automated: `task e2e` (including `vertical-rl`, `vertical-lr`, mixed horizontal/vertical inline span, busy-background/hover-only fixture cases, geometry and exact horizontal preset assertions)
- Manual Firefox: `task serve` + `task dev`, check the fixture at Compact, Comfortable, and Large in light and dark themes, and check a real vertical-writing Japanese page such as Aozora Bunko best-effort, recording whether it was checked; confirm readable placement, no overlap/overflow, hover-only stability, visible focus indicator, tooltip clamping, and unchanged horizontal fixture behavior.
- Manual result (2026-12-30): checked headless Firefox with the built extension and fixture server, visually inspecting screenshots for Compact, Comfortable, and Large in light and dark themes. `vertical-rl`, `vertical-lr`, host override, busy-background, mixed horizontal/inline vertical, site-provided ruby, and excluded vertical samples rendered with readable placement and no overflow (`scrollWidth === clientWidth`); excluded vertical code/`translate="no"` stayed unannotated and site ruby markup was unchanged. Hover-only readings were hidden before focus, revealed on keyboard focus and pointer hover with identical column geometry (`272, 301.47, 51.13×530` before/after), the focus dotted underline was visible, and the vertical-text tooltip stayed `horizontal-tb`, viewport-clamped, `pointer-events: none`, and hid on Escape. Horizontal preset values and placement were unchanged. Real page `https://tategaki.jp/read` produced 635 annotations (564 in `vertical-rl` content) with `ruby-position: over`, logical spacing, and no overflow; extension console errors were 0 (the page's own React hydration error and Firefox telemetry errors were unrelated to Ygana).

## Docs impact

- Tutorial: none.
- How-to: note in `docs/how-to/change-reading-style.md` that spacing follows the page's writing direction; rename the preset table labels to `Inline padding` and `Block-end clearance`, noting that horizontal text maps these to left/right padding and bottom clearance.
- Reference: update the rendering notes in `docs/reference/toolbar-and-storage.md` and the overview in `README.md`.
- Explanation: update the native ruby layout/rendering note in `docs/explanation/architecture-and-privacy.md`.
