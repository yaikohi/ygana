# 013 — Reliable furigana placement and dotted hovered-word underline

Status: done
Phase: 1 — Verify in Firefox and tune rendering

## Problem / user story

As a Ygana user, I want furigana to stay above its base text even on pages with aggressive ruby CSS, and I want the annotated word under the pointer or keyboard focus to have a dotted underline so it is clear which word the reading and tooltip target without looking like a hyperlink.

## Acceptance criteria

- [x] Ygana ruby and reading elements explicitly keep native ruby layout (`display: ruby`, `ruby-position: over`, `display: ruby-text`, static positioning, and neutralized transforms with a small bottom clearance) with enough priority to resist host-page overrides, so readings stay above their base text without opaque reading backing covering the base glyph tops.
- [x] Hovering or focusing a Ygana-annotated word draws a dotted underline beneath the base word without underlining its furigana and without changing layout; blur or pointer leave removes the underline.
- [x] Hover-only mode, dictionary tooltip behavior, site-provided ruby, and excluded content remain unchanged.
- [x] Unit tests cover the protected ruby/reading declarations, reading-to-base clearance, and dotted hover/focus underline rule; Firefox e2e checks the computed ruby layout, reading clearance, hover-only reveal stability with tolerance for subpixel scroll offsets, and focus underline on/off and style.
- [x] Documentation notes the dotted hover/focus underline and the protected native ruby layout.

## Out of scope

- User-configurable underline style or color.
- Vertical-writing layout, Chrome support, and performance work.
- Changes to the dictionary tooltip contents or positioning.

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Manual Firefox: hover and focus annotated words in the fixture and a real page to confirm the base word has a dotted underline, readings remain above their base text, and hover-only reveal does not shift layout.
- Completed manual Firefox on 2026-12-30 in Firefox 162.0.2 (Linux) using the built MV3 extension loaded as a temporary add-on and driven via Marionette: checked the `nanaism/yomiyasu` GitHub README and issue #35. Both pages rendered Ygana rubies (3275 on the README, 122 on the issue) with no nested rubies, no Ygana markup in head/code/excluded content, no changes to the page title, and no horizontal overflow; hover-only readings were hidden by default and revealed on focus with a dotted underline and no layout shift. Focusing a word opened the fixed dictionary tooltip with word and individual-kanji entries, no pointer events, a viewport-clamped position directly below the anchor, and Escape hid it. Turbo SPA navigation back to the README re-annotated the new page with no console or extension errors. Hidden readings keep reserved ruby width, so tightly packed headings such as the issue title show extra spacing between base characters, matching the hover-only no-shift behavior.

## Docs impact

- Tutorial: none.
- How-to: note the dotted hover/focus underline in `docs/how-to/hide-readings-until-hover.md` and `docs/how-to/look-up-kanji.md`.
- Reference: update rendering notes in `docs/explanation/architecture-and-privacy.md` and the overview in `README.md`.
- Explanation: covered by the architecture rendering note.
