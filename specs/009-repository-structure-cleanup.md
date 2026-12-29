# 009 — Repository structure cleanup

Status: done
Phase: Maintenance after Phase 6

## Problem / user story

As a maintainer, I want the repository layout and documentation to have one clear home for each kind of file, so that contributors and agents do not confuse fixtures with unit tests or follow duplicated, outdated instructions.

## Acceptance criteria

- [x] Given a contributor looks for test assets, when they inspect the repository root, then the manual/e2e fixture lives under `fixtures/test.html` rather than `test/test.html`, and `scripts/serve.mjs`, `scripts/e2e.mjs`, `README.md`, `AGENTS.md`, `PLAN.md`, and current documentation references use the new path. The served fixture URL remains `/test.html` so e2e and manual URLs keep working.
- [x] Given a reader wants release installation steps or task commands, when they open `README.md`, then it provides a short summary and links to `docs/how-to/install-from-release.md` and `docs/reference/build-artifacts-and-commands.md` instead of maintaining separate full copies. The release file list is stated consistently in one canonical place.
- [x] Given an agent reads `AGENTS.md`, when it checks the layout and docs map, then the layout describes directory roles and important entry points rather than an exhaustive file inventory, and the docs map does not advertise a missing `docs/tutorials/` directory. Either add a real tutorial page and index entry or remove the tutorial line until one exists.
- [x] Given the repository working tree contains a local `theloop.md` note, when the change is complete, then the note is no longer inside the repository working tree, `.gitignore` has no unnecessary `theloop.md` rule, and `wxt.config.ts` has no `zip.excludeSources` special case for it.
- [x] Given a maintainer changes fixture text or adds a Firefox e2e scenario, when they inspect `scripts/e2e.mjs`, then browser/server launch and cleanup are separated from scenario checks (for example under `scripts/e2e/`), and fixture text/expected readings come from one shared source or from the fixture rather than duplicated constants in one 944-line file.
- [x] Given a reader opens a completed spec, when they read old behavior or moved paths, then completed specs clearly identify themselves as historical snapshots and do not present moved `.pi` paths or superseded defaults as current instructions. At minimum, clarify `specs/002-audit-fixes.md` and `specs/005-hover-only-readings.md` and add an index/note for completed specs if useful.
- [x] Given a dictionary payload is added or renamed, when the WXT data module and manifest `web_accessible_resources` are checked, then their dictionary asset names come from one shared list rather than duplicated arrays.
- [x] Given the cleanup is complete, when `task check`, `task e2e`, and `task package` run, then all pass and `task e2e` still exercises the renamed fixture.
- [x] Given the cleanup is complete, when `PLAN.md` and `docs/` are inspected, then the spec is linked from the relevant plan/backlog bookkeeping, affected docs match the new paths, and the spec status is updated.

## Out of scope

- Changing extension behavior, annotation logic, tooltip behavior, options UI, or storage schema.
- Adding new features from the product backlog or changing the release strategy.
- Reworking source code under `src/` beyond import/path updates required by the structural cleanup.

## Verification

- Automated: `task check`, `task e2e`, `task package`
- Manual Firefox: not required; fixture URL and extension behavior must remain unchanged.

## Docs impact

- Tutorial: none (do not add `docs/tutorials/` unless needed to resolve the docs-map mismatch).
- How-to: keep `docs/how-to/install-from-release.md` as the canonical release install/update/uninstall guide; `README.md` links to it.
- Reference: keep `docs/reference/build-artifacts-and-commands.md` as the canonical command/artifact/CI reference; update paths and dictionary asset references.
- Explanation: update architecture/docs references to the fixture and spec history only if needed.
