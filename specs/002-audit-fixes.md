# 002 — Audit fixes: exclusion safety, toggle consistency, tests, and docs

Status: done
Phase: 1–2 (cross-cutting audit follow-up)

> Historical snapshot: this spec records the change as originally completed. Spec 009 moved `test/test.html` to `fixtures/test.html`, and the local `.pi/workflows/feature-team.js` and `.pi/prompts/team-feature.md` workflow files mentioned below are no longer part of this repository. Current setup, paths, and commands are in `AGENTS.md` and `docs/`.

## Problem / user story

As a Japanese learner and maintainer, I want the audit findings fixed so dynamic page changes cannot corrupt excluded content, the site toggle stays correct across clicks and tabs, failures are recoverable, and the tests, docs, and roadmap match reality.

## Acceptance criteria

- [x] Given a text node changes in place inside `<title>`, `<head>`, `code`, `pre`, `contenteditable`, `translate="no"`, existing `ruby`/`rt`, or a form field, when the observer processes it, then no Ygana ruby is inserted and the content is unchanged. Tests cover character-data mutations inside each excluded ancestor and verify that Japanese `document.title` updates stay plain text.
- [x] Given the toolbar toggle is clicked rapidly or from two tabs on the same exact hostname, when storage updates resolve, then no toggle is lost. Toggling updates every open tab for that exact hostname (page content and badge/title) immediately, and pages remain consistent with stored state. Tests cover serialized store updates and background click/message/broadcast behavior. This supersedes the “live synchronization in other already-open tabs” out-of-scope line in `specs/001-site-toggle.md`; update that spec or the user docs so they do not contradict the new behavior.
- [x] Given the tokenizer fails to load once, when more page content appears and loading succeeds on retry, then annotation recovers without reloading the page. A test covers a rejected load followed by a successful retry.
- [x] Given a manual Firefox check, when the test fixture (then `test/test.html`, now `fixtures/test.html`) is loaded, then static/dynamic annotations work and `pre/code`, `input`, `contenteditable`, `translate="no"`, existing `ruby`, and dynamic excluded/title updates are untouched. The page includes visible cases for these exclusions, and automated entrypoint integration tests cover initial enable/disable, toolbar click → storage → message, message routing, badge/title refresh, and broadcast to multiple matching tabs via mocked browser/storage. Manual Firefox checklist completed on 2026-12-29 in Firefox 162.0.2 (Linux 7.3.6, headless) with the built MV3 extension loaded as a temporary add-on: static/dynamic annotation, exclusions, existing ruby, dynamic excluded/title updates, SPA-style pushState update, two-tab toggle/badge/title sync, and reload/restart persistence all passed.
- [x] Given the repository is read as documentation, when a user opens the project, then a root `README.md` explains install, use, privacy/data handling, and development; `LICENSE` contains the MIT license declared in `package.json`; `docs/README.md` only lists documentation that exists; `docs/explanation/architecture-and-privacy.md` explains the architecture, exclusions, permissions, local storage, and offline dictionary; and the how-to/reference pages describe immediate multi-tab toggle behavior.
- [x] Given a future agent reads the project, when checking `PLAN.md`, `AGENTS.md`, and the feature workflow, then stale checkbox/future-work entries are corrected, the Phase 5 guard target points to the WXT config/package version rather than the deleted `extension/manifest.json`, the malformed Phase 7 bullet is split, and `.pi/workflows/feature-team.js` plus `.pi/prompts/team-feature.md` no longer hardcode `/home/ykhi/projects/ygana-firefox`. All changes are covered by `npm run check` and committed atomically on `feat/002-audit-fixes`.

## Out of scope

- New product features beyond the audit fixes (global master toggle, reading display options, hover mode, dictionary lookup, popup/options UI, background tokenizer, Nix packaging)
- Chrome adapter or release publishing
- Dependency upgrades and the full dev-dependency `npm audit` report; `npm audit --omit=dev` is already clean
- Merging into `main` or pushing any branch

## Verification

- Automated: `npm run check`; new tests for character-data exclusion safety, serialized toggles, multi-tab broadcast/badge consistency, tokenizer retry, and background/content entrypoint wiring.
- Manual Firefox: completed 2026-12-29 in Firefox 162.0.2 (Linux 7.3.6, headless) using `npm run serve` and the built MV3 extension loaded as a temporary add-on. Verified on the test fixture (then `test/test.html`, now `fixtures/test.html`): static paragraph gets 5 ruby readings; existing `<ruby>` untouched; `pre/code`, `input`, `textarea`, `contenteditable`, and `translate="no"` untouched; dynamic button annotates the new paragraph; dynamic excluded-content mutations and Japanese `document.title` update stay plain text; SPA-style `history.pushState` plus DOM update still annotates. Two tabs on `http://localhost:8765/test.html`: toggling one toolbar button removes annotations from both tabs immediately and updates both tabs' badges/titles to `OFF`; reload keeps the site disabled; toggling back on re-annotates both tabs without reload and restores `ON` badges/titles; quitting and restarting Firefox on the same profile keeps the disabled state and `OFF` badge/title.

## Docs impact

- Tutorial: none
- How-to: update `docs/how-to/disable-a-site.md` for immediate multi-tab behavior
- Reference: update `docs/reference/toolbar-and-storage.md` for multi-tab sync and exclusion/retry behavior
- Explanation: create `docs/explanation/architecture-and-privacy.md`; update `docs/README.md` to remove nonexistent quadrants and link existing pages
- Root metadata: create `README.md` and `LICENSE`
- Project workflow: update `AGENTS.md`, `PLAN.md`, `.pi/workflows/feature-team.js`, `.pi/prompts/team-feature.md`, and the test fixture as needed
