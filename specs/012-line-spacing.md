# 012 — Natural line spacing for furigana

Status: done
Phase: 1 — Verify in Firefox and tune rendering

## Problem / user story

As a Ygana user, I want lines containing Ygana furigana to reserve enough vertical space for their readings, so that readings do not overlap or obscure the line of text above on tightly spaced pages.

## Acceptance criteria

- [x] Ygana furigana participates in vertical line layout instead of being positioned outside the line box, so annotated line boxes naturally expand to make room for `<rt>` readings on pages with tight line heights (for example, 14px text at 125% line height).
- [x] On multi-line Japanese text, readings stay directly above their base text and no reading overlaps, clips, or obscures text on the line above; blocks without Ygana annotations keep their existing line spacing.
- [x] Reading placement, size, color, opaque backing, reading script, light/dark theme, and hover/focus behavior remain unchanged; hover-only mode still hides readings with `visibility: hidden` and reveals them on hover or focus without shifting layout.
- [x] Flex/inline-flex text runs continue to align and wrap without horizontal overflow or unreasonable height growth.
- [x] Site-provided `<ruby>` elements and excluded content remain untouched.
- [x] Unit tests and Firefox e2e checks cover the new vertical layout: update the `rt` positioning expectation, add a geometry assertion that a reading on a tight two-line fixture does not intersect the line above, and keep all existing annotation, hover-only, theme, tooltip, and options checks passing.
- [x] Documentation describes the automatic spacing behavior; no new user-facing setting is introduced.

## Out of scope

- User-adjustable line spacing, spacing presets, or per-site spacing controls.
- Changing line spacing on pages or blocks without Ygana annotations.
- Changing furigana font size, color, backing, reading script, or tooltip behavior.
- Vertical-writing (`writing-mode`) layout, Chrome support, and performance work.

## Verification

- Automated: `npm run check` (typecheck, unit tests, build, lint; only the expected kuromoji `DANGEROUS_EVAL` warning is allowed).
- Automated: `npm run e2e` (real headless Firefox smoke test, including the tight-line-height fixture and a vertical non-overlap geometry check).
- Manual Firefox: `task serve` + `task dev`, then check `fixtures/test.html` (especially the flex notice) and a real tightly spaced Japanese page or GitHub README; verify that readings do not overlap the line above, lines without annotations are unchanged, hover/focus reveal does not jump, and light/dark reading colors stay readable.
- Completed manual Firefox on 2026-12-30 in Firefox 162.0.2 (Linux, headed Wayland session) using the built MV3 extension loaded as a temporary add-on, the fixture server from `task serve` at `http://localhost:8765/test.html`, and the real GitHub Japanese README `EbookFoundation/free-programming-books/books/free-programming-books-ja.md`, driven via Marionette with screenshots of each state captured and inspected: verified tight-line readings reserve vertical space and stay clear of the line above while the unannotated hiragana block keeps 2×17.5px line spacing; flex notice wraps to two lines without horizontal overflow or excessive height; hover-only readings are hidden by default and reveal on hover and keyboard focus with 0px layout shift; light (`#06c` on white backing) and dark (`#8ab4f8` on black backing) readings remain readable; reloading the fixture after options theme and hover-only changes applied the selected appearance; and the GitHub README rendered 938 Ygana rubies on its dark page with readable readings that stayed clear of neighboring lines, leaving site-provided ruby and excluded content untouched.

## Docs impact

- Tutorial: none.
- How-to: update `docs/how-to/hide-readings-until-hover.md` if needed to note that hidden readings keep their reserved space.
- Reference: update `docs/reference/toolbar-and-storage.md` or the rendering notes to state that Ygana annotations reserve vertical space for readings.
- Explanation: update `docs/explanation/architecture-and-privacy.md` to describe the in-flow line-box behavior and unchanged site-ruby handling.
