# 024 — Temporary reveal-all for hover-only readings

Status: done
Phase: 2 — Controls, options, and hover

## Problem / user story

As a Ygana user who hides readings until hover or focus, I want to reveal every reading on a page while I hold a shortcut, so that I can scan a page without changing my saved hover-only preference.

## Acceptance criteria

- [x] On an enabled page, holding `Shift` outside editable fields temporarily reveals all Ygana `<rt>` readings on the page, including annotations added later while the key is held, without writing to storage or reloading.
- [x] Releasing `Shift`, the window losing focus, the tab becoming hidden, or the site being disabled restores the normal hover-only hidden state.
- [x] Pressing `Shift` inside an `input`, `textarea`, `select`, or `contenteditable` field does not trigger reveal-all.
- [x] Hover and keyboard focus continue to reveal individual readings normally, site-provided `<ruby>` elements remain untouched, hidden readings keep their reserved space, and disabled sites ignore the shortcut.
- [x] The saved `appearance.hoverOnly` value and any per-site `hoverOnly` override are unchanged by temporary reveal-all; no new Storage key or permission is added.
- [x] Unit tests cover the reveal-all class helper, editable-target detection, keyboard/blur/visibility behavior, disabled-site handling, and the reveal CSS rule.

## Out of scope

- A sticky reveal-all toggle, toolbar badge click, or popup/options control.
- In-page shortcut rebinding and global shortcuts while the browser is unfocused.
- Changing the saved hover-only preference or adding per-site reveal settings.
- Per-site appearance profiles (separate PLAN item).

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Manual Firefox: on the fixture page with hover-only enabled, hold `Shift` and confirm all Ygana readings appear and hide on release; press `Shift` in a text field and confirm nothing changes; hold `Shift`, blur the window or hide the tab, and confirm readings hide; disable the site and confirm `Shift` has no effect; confirm `appearance.hoverOnly` stays `true`.
- Manual Chrome: load `.output/chrome-mv3/` unpacked in Chrome 120+ (or desktop Chromium 120+ per ADR 004) and repeat the reveal-all check, recording browser version, load result, and console errors.

Automated verification result (2026-12-31): `task check` passed (typecheck, Oxlint, Oxfmt, 36 test files / 244 tests, Firefox build, `web-ext lint`, Chrome package verification, fallow), and `task e2e` passed with real-Firefox checks for Shift reveal-all showing and hiding readings. Manual visual Firefox and Chrome checks remain pending.

## Docs impact

- Tutorial: none.
- How-to: document holding `Shift` for temporary reveal-all in `docs/how-to/hide-readings-until-hover.md`.
- Reference: document the behavior and non-persistence in `docs/reference/toolbar-and-storage.md`.
- Explanation: describe the reveal-all class and clearing behavior in `docs/explanation/architecture-and-privacy.md`.
