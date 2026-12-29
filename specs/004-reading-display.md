# 004 — Reading display option: hiragana vs katakana

Status: ready
Phase: 2

## Problem / user story

As a Japanese learner, I want to choose whether Ygana displays furigana readings in hiragana or katakana, so readings match the script I am currently practicing without changing the underlying page text.

## Acceptance criteria

- [ ] Given no saved reading-script setting, when Ygana annotates kanji, then readings are shown in hiragana as before (`今日` → `きょう`); missing or invalid stored values fall back to hiragana.
- [ ] Given a loaded extension, when the options page is opened, then it provides a labelled **Reading script** control with **Hiragana** and **Katakana** choices, initializes it from stored settings, and saves changes automatically to `browser.storage.local`.
- [ ] Given **Katakana** is selected, when kanji are annotated, then readings are shown in katakana (`今日` → `キョウ`); given **Hiragana** is selected, they are shown in hiragana (`今日` → `きょう`). Existing site-provided `<ruby>` elements are never modified.
- [ ] Given a page has existing Ygana furigana, when the reading script is changed in the options page, then its `<rt>` readings update immediately without reloading, and later dynamically added kanji use the newly selected script.
- [ ] Given the reading script was saved, when the page reloads or Firefox restarts, then the options page and rendered readings reflect the stored choice, and switching script repeatedly does not duplicate annotations or alter the base text.
- [ ] Given the implementation is reviewed, then the options page, README, how-to guide, and reference explain the choice, default, storage field, and live-update behavior.

## Out of scope

- Per-site reading-script overrides
- Mixed script within one reading, or reading conversion beyond hiragana ↔ katakana
- Changing the reading source, dictionary, annotation scope, furigana colors, or theme
- Romaji, handwritten-style readings, or font selection
- Chrome support

## Verification

- Automated: `npm run check`; unit tests for hiragana/katakana conversion, appearance defaults and invalid-value fallback, options form behavior, persisted `readingScript`, live updates of existing and dynamic annotations, and preservation of base text/existing ruby. Build confirms the options page still wires correctly.
- Manual Firefox: load the built extension and open the options page from Firefox's extension details; on `test/test.html` verify default hiragana readings, switch to katakana and confirm existing readings change without reload, click the dynamic button and confirm new readings are katakana, switch back and confirm no duplicate ruby or changed base text, then reload and restart Firefox to confirm persistence; existing `<ruby>` remains untouched.

## Docs impact

- Tutorial: none
- How-to: create `docs/how-to/change-reading-script.md`
- Reference: update `docs/reference/toolbar-and-storage.md` for the options control, `readingScript` storage field, and default
- Explanation: none; update `docs/README.md`, `README.md`, and `AGENTS.md` if they describe options or expected readings
