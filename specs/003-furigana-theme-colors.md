# 003 — Furigana color option per light/dark theme

Status: done
Phase: 2

> Historical snapshot: this spec records the change as originally completed; current behavior, paths, and commands are documented in `README.md` and `docs/`. Spec 009 moved `test/test.html` to `fixtures/test.html`.

## Problem / user story

As a Japanese learner using Ygana on pages with light or dark backgrounds, I want to choose the furigana color for light and dark themes and decide whether Ygana follows my system theme or uses an explicit theme, so readings stay legible without clashing with the page.

## Acceptance criteria

- [x] Given no saved appearance settings, when Ygana renders furigana, then it uses Auto mode with light color `#06c` and dark color `#8ab4f8`; in Auto mode, the rendered color follows `prefers-color-scheme`, including when the system preference changes without a reload.
- [x] Given a loaded extension, when the options page is opened, then it provides labelled controls to choose Auto, Light, or Dark and native color inputs for the light-theme and dark-theme furigana colors, initializes them from stored values, and saves changes to `browser.storage.local`.
- [x] Given saved appearance settings, when a page renders furigana, then the selected theme determines the color: Light always uses the light color, Dark always uses the dark color regardless of the system preference, and Auto uses the system preference; missing or invalid stored values fall back to the defaults.
- [x] Given a page is open with furigana, when appearance settings are changed in the options page, then open tabs update the furigana color without reloading.
- [x] Given appearance settings were saved, when the page reloads or Firefox restarts, then the options page and rendered furigana reflect the stored settings.
- [x] Given the extension is installed, when a user inspects it in Firefox's extension details, then the options page is reachable from there, and the docs explain how to open it, change settings, and what is stored.

## Out of scope

- Per-site color or theme overrides
- Curated color presets beyond native color inputs
- Changing page backgrounds, `<rt>` size, or hover behavior
- Popup UI, toolbar behavior changes, hiragana/katakana display, hover-only mode, or dictionary lookup
- Chrome support

## Verification

- Automated: `npm run check`; unit tests for appearance defaults and invalid-value parsing, storage, options form behavior, theme/color application, live content-script updates, and manifest options page wiring.
- Manual Firefox: load the built extension, open the options page from Firefox's extension details, and verify on `test/test.html` that Auto follows light and dark `prefers-color-scheme`, explicit Light and Dark override the system preference, changing theme and colors updates an open tab without reload, saved settings survive reload and Firefox restart, and invalid stored values fall back safely. Verified in Firefox 162.0.2 (headless temporary add-on via `web-ext`, 30/30 checks plus restart persistence checks).

## Docs impact

- Tutorial: none
- How-to: create `docs/how-to/change-furigana-color.md`
- Reference: update `docs/reference/toolbar-and-storage.md` for the options page, appearance storage schema, and defaults
- Explanation: none; update `docs/README.md` links
