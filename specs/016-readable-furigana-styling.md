# 016 — Readable furigana styling on busy pages

Status: done
Phase: 1 — Verify in Firefox and tune rendering

## Problem / user story

As a Ygana user, I want readings to stay legible when pages have tight text, small type, or busy colored backgrounds, without giving up Ygana's native ruby placement or user-selected light/dark colors.

## Acceptance criteria

- [x] Ygana readings use a slightly larger, heavier style with clearer separation from the base text: `font-size: 0.62em`, `font-weight: 600`, horizontal padding `0.22em`, `border-radius: 3px`, and `0.32em` bottom clearance, while keeping `line-height: 1`, native `ruby-text` flow, opaque theme backing, and the existing protected layout properties.
- [x] Default reading colors improve contrast on the theme backing: light `#0052a3` on `#fff` and dark `#9ccaff` on `#000`, while still editing, persisting, and resetting through the existing appearance controls and CSS variables.
- [x] The popup/options preview reflects the tuned reading proportions and new default colors.
- [x] Hover-only hiding/reveal, focus underline, reading script, tooltip behavior, site-provided ruby, excluded content, and hover-only layout stability remain unchanged.
- [x] Unit tests cover the tuned CSS values and new appearance defaults; Firefox e2e checks the computed reading style and default color in the real content script; the fixture includes a busy-background sample for manual readability checks.
- [x] Documentation records the new defaults and the tuned reading styling.

## Out of scope

- User-selectable reading size presets (next Phase 1 item), per-site appearance profiles, and vertical-writing layout.
- Changing line spacing on unannotated blocks or changing the dictionary tooltip surface.
- Chrome support and performance work.

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Manual Firefox: `task serve` + `task dev`, then check `fixtures/test.html` (including the busy-background sample) and a real GitHub Japanese README in light and dark themes; confirm readings are readable, stay clear of neighboring lines and busy backgrounds, reserve space without hover-only shifts, and keep tooltip/exclusion behavior unchanged.
- Manual result: the busy-background fixture and `https://github.com/nanaism/yomiyasu` README stayed readable in light (`#0052a3` on `#fff`) and dark (`#9ccaff` on `#000`) themes, with no overflow or page/extension errors; the e2e suite covers hover-only layout stability.

## Docs impact

- Tutorial: none.
- How-to: update default colors in `docs/how-to/change-furigana-color.md`.
- Reference: update appearance defaults in `docs/reference/toolbar-and-storage.md`.
- Explanation: update defaults and reading styling notes in `docs/explanation/architecture-and-privacy.md` and the overview in `README.md`.
