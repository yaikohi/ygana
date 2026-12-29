# 008 — Word tooltip entry and individual-kanji toggle

Status: implemented
Phase: 2

> Historical snapshot: this spec records the change as originally implemented; current behavior, paths, and commands are documented in `README.md` and `docs/`. Spec 009 moved `test/test.html` to `fixtures/test.html`.

## Problem / user story

As a Japanese learner hovering an annotated word, I want the tooltip to show the matching word and its reading/meaning first, and optionally hide the per-character entries, so I can look up the word I actually hovered instead of only individual kanji.

## Acceptance criteria

- [x] Given a Ygana ruby is hovered or focused, then the tooltip's first entry is the matching word from the bundled JMdict payload with readings in the configured script and up to four English meanings; inflected tokens use the tokenizer base form (`data-ygana-word`) when available.
- [x] Given the new options checkbox **Show individual kanji entries below the matching word** is on (default), then individual KANJIDIC2 kanji entries follow the word entry in text order; turning it off shows only the word entry and does not load KANJIDIC2.
- [x] Given the setting is stored in `appearance.showIndividualKanji`, then invalid/missing values default to `true`, open tabs update a visible tooltip live, and the value survives reloads.
- [x] Given either or both dictionaries fail to load, then Ygana logs a safe warning, keeps any available entry, leaves annotation intact, and retries the failed dictionary on the next tooltip attempt.
- [x] Given the extension is packaged, then both payloads and notices are in the archive and web-accessible resources, each compressed payload is at most 2 MiB, and docs/ADRs record sources and licenses.
- [x] Given existing tooltip behavior (viewport clamping, pointer-events none, Escape/blur hide, reading-script refresh, site toggle), then it continues to work and tests/e2e pass.

## Out of scope

- Additional dictionary sources, non-English meanings, audio, stroke order, or usage examples
- Remote dictionary services or user-editable dictionaries
- A separate toggle for the word entry itself

## Verification

- Automated: `task check`, `task e2e`, and `task package` pass; unit/DOM tests cover word-first rendering, `data-ygana-word` base-form lookup, the live option toggle, lazy loading/skip of KANJIDIC2, retry, and e2e checks real word/kanji entries and options persistence.
- Manual Firefox: visual styling/layout of the word-first tooltip and options checkbox still needs a manual Firefox check.

## Docs impact

- Tutorial: none
- How-to: update `docs/how-to/look-up-kanji.md`
- Reference: update `docs/reference/dictionary-data.md`, `docs/reference/toolbar-and-storage.md`, `docs/reference/build-artifacts-and-commands.md`
- Explanation: update `docs/explanation/architecture-and-privacy.md`
- Project docs: add `docs/decisions/002-jmdict-word-tooltip.md`, `data/JMDICT-NOTICE.md`, `scripts/build-jmdict-data.mjs`; update `README.md`, `AGENTS.md`, and `PLAN.md`
