# 004 — Reading display option: hiragana vs katakana

Status: done
Phase: 2

> Historical snapshot: this spec records the change as originally completed; current behavior, paths, and commands are documented in `README.md` and `docs/`. Spec 009 moved `test/test.html` to `fixtures/test.html`.

## Problem / user story

As a Japanese learner, I want to choose whether Ygana displays furigana readings in hiragana or katakana, so readings match the script I am currently practicing without changing the underlying page text.

## Acceptance criteria

- [x] Given no saved reading-script setting, when Ygana annotates kanji, then readings are shown in hiragana as before (`今日` → `きょう`); missing or invalid stored values fall back to hiragana.
- [x] Given a loaded extension, when the options page is opened, then it provides a labelled **Reading script** control with **Hiragana** and **Katakana** choices, initializes it from stored settings, and saves changes automatically to `browser.storage.local`.
- [x] Given **Katakana** is selected, when kanji are annotated, then readings are shown in katakana (`今日` → `キョウ`); given **Hiragana** is selected, they are shown in hiragana (`今日` → `きょう`). Existing site-provided `<ruby>` elements are never modified.
- [x] Given a page has existing Ygana furigana, when the reading script is changed in the options page, then its `<rt>` readings update immediately without reloading, and later dynamically added kanji use the newly selected script.
- [x] Given the reading script was saved, when the page reloads or Firefox restarts, then the options page and rendered readings reflect the stored choice, and switching script repeatedly does not duplicate annotations or alter the base text.
- [x] Given the implementation is reviewed, then the options page, README, how-to guide, and reference explain the choice, default, storage field, and live-update behavior.

## Out of scope

- Per-site reading-script overrides
- Mixed script within one reading, or reading conversion beyond hiragana ↔ katakana
- Changing the reading source, dictionary, annotation scope, furigana colors, or theme
- Romaji, handwritten-style readings, or font selection
- Chrome support

## Verification

- Automated: `npm run check`; unit tests for hiragana/katakana conversion, appearance defaults and invalid-value fallback, options form behavior, persisted `readingScript`, live updates of existing and dynamic annotations, and preservation of base text/existing ruby. Build confirms the options page still wires correctly.
- Manual Firefox: load the built extension and open the options page from Firefox's extension details; on `test/test.html` verify default hiragana readings, switch to katakana and confirm existing readings change without reload, click the dynamic button and confirm new readings are katakana, switch back and confirm no duplicate ruby or changed base text, then reload and restart Firefox to confirm persistence; existing `<ruby>` remains untouched. Completed on 2026-12-29 in Firefox 162.0.2 (Linux 7.3.6, non-headless) using `npm run serve` and the built MV3 extension loaded as a temporary add-on via `web-ext run`, driven through Marionette: 44/44 checks passed. Verified default hiragana (今日→きょう, 15 annotations), options page labelled Reading script with Hiragana/Katakana initialized from storage, auto-save to `browser.storage.local`, live `storage.onChanged` conversion to katakana without reload (今日→キョウ) and back to hiragana with unchanged annotation count (21/21) and base text, site-provided `<ruby>漢字<rt>かんじ</rt></ruby>` untouched throughout, dynamic button adding katakana readings, reload persistence, Firefox quit and restart on the same profile keeping `readingScript: "katakana"` in storage and rendering it in options and page content, and invalid stored `readingScript` falling back to hiragana live and in the options page.

## Docs impact

- Tutorial: none
- How-to: create `docs/how-to/change-reading-script.md`
- Reference: update `docs/reference/toolbar-and-storage.md` for the options control, `readingScript` storage field, and default
- Explanation: update `docs/explanation/architecture-and-privacy.md` for the `readingScript` appearance field and live `<rt>` conversion; update `docs/README.md`, `README.md`, and `AGENTS.md` if they describe options or expected readings
