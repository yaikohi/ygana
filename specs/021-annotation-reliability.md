# 021 — Annotation reliability for overlapping and in-place mutations

Status: done
Phase: 1 — Verify in Firefox and tune rendering

## Problem / user story

As a Ygana user, I want dynamic pages to annotate each changed passage once with the right surrounding text, so that in-place updates do not miss context, duplicate work, or cause unnecessary observer churn on long pages.

## Acceptance criteria

- [x] Given `processRoots` receives overlapping or duplicate roots (for example an added ancestor and its added descendant), when it runs, each text node is tokenized and processed at most once in that call; duplicate ruby/ruby wrappers never appear.
- [x] Given a character-data mutation happens inside an inline element, when the observer processes it, tokenization uses the full inline group within the nearest block boundary rather than only the mutated text node; existing exclusions and site-provided ruby remain untouched and changed text is re-annotated without duplicating unchanged rubies.
- [x] Given Ygana replaces a text node with its own ruby/plain segments or refreshes readings, when the observer receives those mutation records, it ignores Ygana-owned nodes and does not schedule a redundant follow-up flush; a real page mutation made during processing is still queued.
- [x] Existing annotation, excluded-node, hover-only, tooltip, appearance, site-toggle, and dynamic/SPA behavior remain unchanged; no new dependencies, permissions, or storage fields.
- [x] Unit tests cover overlapping roots, duplicate text nodes, inline character-data context, excluded ancestors, and self-mutation filtering; e2e covers an in-place inline update and verifies no duplicate rubies.
- [x] Documentation explains the observer ownership filtering and mutation-root expansion rules where the annotation pipeline is described.

## Out of scope

- Moving the tokenizer to a background worker, batching visible-only processing, or other Phase 3 performance work.
- Shadow DOM observation, mutation of removed-node siblings, or reflow heuristics for flex/grid/table layouts.
- Changing tokenizer behavior, dictionaries, annotation planning, or visual styling.

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Manual Firefox: `task serve` + `task dev`, click Update dynamic inline text in `fixtures/test.html` and mutate inline text on a real Japanese page, confirming context, no duplicate rubies, and no console errors.
- Manual result (2026-12-30): headless Firefox loaded the built extension on `https://github.com/nanaism/yomiyasu`; after mutating an appended inline span to `漢字のテスト`, the paragraph contained one Ygana ruby with surface `漢字`, reading `かんじ`, no nested rubies, and no extension or browser errors. `task e2e` verified the fixture in-place inline update with no duplicate rubies and no uncaught extension errors.

## Docs impact

- Tutorial: none.
- How-to: none.
- Reference: none.
- Explanation: update the observer/annotation flow notes in `docs/explanation/architecture-and-privacy.md` and the invariants in `AGENTS.md` if needed.
