# 007 — Hover dictionary entry

Status: done
Phase: 2

> Historical snapshot: this spec records the change as originally completed; current behavior, paths, and commands are documented in `README.md` and `docs/`. Spec 009 moved `test/test.html` to `fixtures/test.html`.

## Problem / user story

As a Japanese learner reading annotated pages, I want to hover or keyboard-focus an annotated kanji and see its readings and English meanings offline, so I can check unfamiliar kanji without leaving the page or sending data over the network.

## Acceptance criteria

- [x] Given a page with Ygana annotations enabled, when the pointer enters or keyboard focus moves to a Ygana-owned `<ruby class="ygana-ruby">`, then a tooltip appears near that ruby and shows an entry for each unique kanji in its base text in order, including its KANJIDIC2 on/kun readings (in the configured reading script) and up to four English meanings; the tooltip hides on pointer leave or blur, and Escape hides it immediately.
- [x] Given the dictionary payload has not loaded yet, when the first tooltip is needed, then it is loaded lazily from the bundled extension asset and reused afterward; a failed load is reported safely and does not break annotation, and no external network request is made at runtime or build time.
- [x] Given the packaged extension is inspected, then it contains the gzipped KANJIDIC2-derived payload and attribution/license notice, the compressed payload is at most 2 MiB, and the data source and license are documented in the ADR and reference docs.
- [x] Given a Ygana ruby contains multiple kanji, a kanji missing from the dictionary, or site-provided `<ruby>`/excluded regions exist, then entries are shown only for Ygana-owned kanji that have data, missing kanji are skipped, and site-provided ruby and excluded regions remain untouched and never trigger the tooltip.
- [x] Given the tooltip is visible, then it is positioned within the viewport without shifting page layout, does not intercept pointer events needed to leave the ruby, is excluded from Ygana annotation and mutation processing, and is removed when annotations are disabled or the site toggles off.
- [x] Given the existing reading-script, hover-only, color, and site-toggle behavior, when the dictionary feature is present, then those behaviors continue to work and the existing automated and browser smoke tests still pass.

## Out of scope

- Word-level JMdict glosses, example sentences, audio pronunciation, stroke-order diagrams, and non-English meanings
- Remote dictionary services, network caching, or user-editable dictionary data
- A separate enable/disable setting for the dictionary tooltip, language selection, or SRS/known-kanji integration
- Annotating or showing tooltips on site-provided `<ruby>` elements and excluded regions
- Changing the existing site toggle, reading-script, color, or hover-only preferences beyond making Ygana rubies focusable for keyboard access

## Verification

- Automated: `task check` passes, including unit tests for the pure dictionary lookup/parsing logic and happy-dom tests for tooltip lifecycle, keyboard focus, Escape, missing entries, viewport clamping, and cleanup; `task e2e` passes in real headless Firefox with a fixture exercising hover/focus tooltips, bundled dictionary loading, hover-only mode, and no uncaught extension errors; `task package` includes the dictionary asset and notice and keeps the compressed payload within the 2 MiB budget.
- Manual Firefox: run `task serve` + `task dev`, check `test/test.html` for tooltip placement, readability, multi-kanji entries, missing-entry behavior, hover and keyboard focus, Escape dismissal, reading-script changes, and that site-provided ruby/excluded regions are untouched; check a real Japanese page for no layout shift or pointer interference.
- Completed automated on 2026-12-29: `task check` and `task e2e` passed locally; `task package` produced the extension with `data/kanjidic2.json.gz` (281,327 bytes, within the 2 MiB budget) and `data/KANJIDIC2-NOTICE.md`.
- Completed manual Firefox on 2026-12-29 in Firefox 162.0.2 (Linux 7.3.6, non-headless, `DISPLAY=:0`) using the built MV3 extension loaded as a temporary add-on and driven via Marionette on `test/test.html` and `https://www3.nhk.or.jp/news/easy/`: verified real-pointer hover and leave on 日本語 with readable tooltip placement and entries 日/本/語 in order; missing-entry ruby 漢𠀋 showed only 漢; keyboard focus opened the tooltip and Escape closed it; switching the reading script to katakana updated both the ruby readings and tooltip to ニチ/ホン/ゴ; site-provided `<ruby>漢字</ruby>`, `code`, `title`, and `translate="no"` content stayed untouched while all 15 Ygana rubies were focusable with `tabindex="0"`; on the real Japanese page, hovering 日本 showed entries 日/本 near the ruby within the viewport, with no document height shift and `pointer-events: none` letting the page receive pointer events underneath; screenshots inspected for fixture and real-page tooltip readability.

## Docs impact

- Tutorial: none
- How-to: add `docs/how-to/look-up-kanji.md`; update `docs/README.md` index
- Reference: add `docs/reference/dictionary-data.md` covering the KANJIDIC2 source, license/attribution, payload format/size budget, lazy loading, and offline build behavior
- Explanation: update `docs/explanation/architecture-and-privacy.md` for hover-tooltip lifecycle, dictionary loading, and privacy/offline behavior
- Project docs: add `data/KANJIDIC2-NOTICE.md` with EDRDG/KANJIDIC2 attribution and CC BY-SA 4.0 terms; update `README.md`, `AGENTS.md`, and `PLAN.md`; link this spec from the Phase 2 hover-dictionary task and record the data-source decision in `docs/decisions/001-kanjidic2-hover-dictionary.md`
