# 020 — Inline boundary handling for punctuation, links, and mixed text

Status: done
Phase: 1 — Verify in Firefox and tune rendering

## Problem / user story

As a Ygana user, I want readings to stay correct when Japanese text is interrupted by inline punctuation, parentheses, links, Latin text, or whitespace, so that tokenization uses the real sentence context and never drops punctuation or produces wrong split readings.

## Acceptance criteria

- [x] Inline text nodes within a block are grouped for tokenization even when an individual node contains only punctuation, parentheses, Latin text, or whitespace; skipped nodes no longer make non-adjacent Japanese text look adjacent to the tokenizer.
- [x] Block elements and excluded elements still end a group; inline elements including links and spans remain part of the same group so words split by inline tags keep their context.
- [x] Punctuation, parentheses, links, Latin text, whitespace, and mixed kanji/kana text stay exactly in place as plain text around annotated kanji; only kanji-bearing tokens with usable readings become ruby, and a token that crosses text-node boundaries is not split into wrong per-node rubies while independent tokens in the same group are still annotated.
- [x] Static, dynamic, and in-place text changes use the same grouping behavior; existing exclusions, site-provided ruby, appearance, hover-only, tooltip, and site-toggle behavior remain unchanged.
- [x] Unit tests cover `planTextRun` and annotator cases for punctuation-only and parenthesis-only inline nodes, link text, mixed Latin/whitespace text, and cross-node token skipping; the fixture and Firefox e2e include an inline-boundary sample with exact base-text and reading assertions.
- [x] Documentation explains the inline grouping rule, and manual Firefox verification confirms the fixture inline-boundary sample and a real Japanese page preserve punctuation, links, and readings.

## Out of scope

- Changing tokenizer behavior, adding a new tokenizer, or adding dictionaries.
- Reconstructing a single ruby around text split across separate DOM elements.
- Per-site annotation rules, edge-case heuristics for HTML table/flex layout, and performance work.
- New storage fields, UI controls, or settings.

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Manual Firefox: `task serve` + `task dev`, check the fixture inline-boundary sample and a real Japanese page (including punctuation and links), confirming text order, annotations, and no console errors.
- Manual result (2026-12-30): headless Firefox loaded the built extension and fixture; `#inline-boundary` rendered `今日は、（天気）ABC ですね。` with readings `今日/きょう` and `天気/てんき`, the punctuation span and link preserved, and the link contained its ruby. `https://github.com/nanaism/yomiyasu` rendered 3,275 Ygana rubies (252 inside links); `task e2e` verified the fixture with no uncaught extension errors, and the fixture screenshot is at `/tmp/ygana-020-inline.png`.

## Docs impact

- Tutorial: none.
- How-to: none.
- Reference: none.
- Explanation: update the annotation pipeline note in `docs/explanation/architecture-and-privacy.md` and the invariant wording in `AGENTS.md` if needed.
