# 002 — Audit fixes: exclusion safety, toggle consistency, tests, and docs

Status: done
Phase: 1–2 (cross-cutting audit follow-up)

## Problem / user story

As a Japanese learner and maintainer, I want the audit findings fixed so dynamic page changes cannot corrupt excluded content, the site toggle stays correct across clicks and tabs, failures are recoverable, and the tests, docs, and roadmap match reality.

## Acceptance criteria

- [x] Given a text node changes in place inside `<title>`, `<head>`, `code`, `pre`, `contenteditable`, `translate="no"`, existing `ruby`/`rt`, or a form field, when the observer processes it, then no Ygana ruby is inserted and the content is unchanged. Tests cover character-data mutations inside each excluded ancestor and verify that Japanese `document.title` updates stay plain text.
- [x] Given the toolbar toggle is clicked rapidly or from two tabs on the same exact hostname, when storage updates resolve, then no toggle is lost. Toggling updates every open tab for that exact hostname (page content and badge/title) immediately, and pages remain consistent with stored state. Tests cover serialized store updates and background click/message/broadcast behavior. This supersedes the “live synchronization in other already-open tabs” out-of-scope line in `specs/001-site-toggle.md`; update that spec or the user docs so they do not contradict the new behavior.
- [x] Given the tokenizer fails to load once, when more page content appears and loading succeeds on retry, then annotation recovers without reloading the page. A test covers a rejected load followed by a successful retry.
- [x] Given a manual Firefox check, when `test/test.html` is loaded, then static/dynamic annotations work and `pre/code`, `input`, `contenteditable`, `translate="no"`, existing `ruby`, and dynamic excluded/title updates are untouched. The page includes visible cases for these exclusions, and automated entrypoint integration tests cover initial enable/disable, toolbar click → storage → message, message routing, badge/title refresh, and broadcast to multiple matching tabs via mocked browser/storage. (Automated portion complete; manual Firefox check pending.)
- [x] Given the repository is read as documentation, when a user opens the project, then a root `README.md` explains install, use, privacy/data handling, and development; `LICENSE` contains the MIT license declared in `package.json`; `docs/README.md` only lists documentation that exists; `docs/explanation/architecture-and-privacy.md` explains the architecture, exclusions, permissions, local storage, and offline dictionary; and the how-to/reference pages describe immediate multi-tab toggle behavior.
- [x] Given a future agent reads the project, when checking `PLAN.md`, `AGENTS.md`, and the feature workflow, then stale checkbox/future-work entries are corrected, the Phase 5 guard target points to the WXT config/package version rather than the deleted `extension/manifest.json`, the malformed Phase 7 bullet is split, and `.pi/workflows/feature-team.js` plus `.pi/prompts/team-feature.md` no longer hardcode `/home/ykhi/projects/ygana-firefox`. All changes are covered by `npm run check` and committed atomically on `feat/002-audit-fixes`.

## Out of scope

- New product features beyond the audit fixes (global master toggle, reading display options, hover mode, dictionary lookup, popup/options UI, background tokenizer, Nix packaging)
- Chrome adapter or release publishing
- Dependency upgrades and the full dev-dependency `npm audit` report; `npm audit --omit=dev` is already clean
- Merging into `main` or pushing any branch

## Verification

- Automated: `npm run check`; new tests for character-data exclusion safety, serialized toggles, multi-tab broadcast/badge consistency, tokenizer retry, and background/content entrypoint wiring.
- Manual Firefox: `npm run serve` plus `npm run dev`; check `test/test.html` static/dynamic annotations, existing ruby, `pre/code`, `input`, `contenteditable`, `translate="no"`, dynamic excluded-content and Japanese title changes stay untouched; open two tabs on `http://localhost:8765/test.html`, toggle one, verify both pages and badges update immediately and state persists across reload/restart. If this cannot be completed in the workflow, record it as pending rather than claiming it passed.

## Docs impact

- Tutorial: none
- How-to: update `docs/how-to/disable-a-site.md` for immediate multi-tab behavior
- Reference: update `docs/reference/toolbar-and-storage.md` for multi-tab sync and exclusion/retry behavior
- Explanation: create `docs/explanation/architecture-and-privacy.md`; update `docs/README.md` to remove nonexistent quadrants and link existing pages
- Root metadata: create `README.md` and `LICENSE`
- Project workflow: update `AGENTS.md`, `PLAN.md`, `.pi/workflows/feature-team.js`, `.pi/prompts/team-feature.md`, and `test/test.html` as needed
