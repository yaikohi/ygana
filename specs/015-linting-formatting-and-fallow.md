# 015 — Oxc linting/formatting and fallow dead-code reduction

Status: done
Phase: 6 — Package, document, and share builds

## Problem / user story

As a Ygana contributor, I want consistent code formatting, linting that catches common mistakes, and automated dead-code detection, so that style is not debated in review, risky code is caught before CI, and unused files, exports, and dependencies do not accumulate.

## Acceptance criteria

- [x] **Oxc tooling is configured and wired into `task check`/CI.** Oxc's `oxlint` and `oxfmt` are added as dev dependencies with committed configuration covering `src/`, `tests/`, `scripts/`, `modules/`, and config files. `task lint:code`, `task format`, and `task format:check` are available; `task check` runs code linting and format checking in addition to the existing typecheck, tests, build, and `web-ext lint`. CI keeps using `task check`, and the existing Firefox `web-ext lint` behavior and single expected kuromoji `DANGEROUS_EVAL` warning remain unchanged.
- [x] **Formatting is enforced and separated from logic changes.** Existing repository files are brought into Oxc formatter compliance in one dedicated formatting-only commit, separate from tooling/configuration and dead-code cleanup commits; reviewing that commit with whitespace ignored shows no semantic changes, and `task check` fails on subsequent formatting drift.
- [x] **Fallow is enforced in `task check`/CI.** A `task dead-code` task runs fallow over `src/`, `tests/`, `scripts/`, and `modules/`, and `task check` runs it so CI fails on new findings. Existing unused files, exports, and dependencies reported by fallow are removed or, only when intentionally part of a public boundary or entry point, justified with narrow documented configuration/annotations; no blanket repository or directory ignores hide findings.
- [x] **No behaviour or offline-build regression.** No runtime behaviour, UI, extension permissions, or release artifacts change. The new tools are dev-only; the build stays offline with no runtime network access, and `task check`, `task e2e`, and `task package` pass.
- [x] **Contributor documentation matches the task surface.** `AGENTS.md` and `docs/reference/build-artifacts-and-commands.md` document the new tasks, `task check` contents, formatting workflow, and fallow/fix policy; npm scripts remain implementation details behind the Taskfile tasks.

## Out of scope

- Replacing Oxc with Biome, ESLint, or Prettier, or adding custom lint plugins/rules beyond configuring the built-in Oxc rule set.
- Type-aware linting or architecture-wide refactors.
- Changes to extension runtime code, UI, dictionary data, `web-ext lint` rules, release workflows, or the pinned Node/Task toolchain.
- Broad dependency upgrades or formatting of generated/vendored directories (`.output/`, `.wxt/`, `node_modules/`, dictionary `data/`).

## Verification

- Automated: `task check`, `task e2e`, and `task package` pass; `task lint:code`, `task format:check`, and `task dead-code` can be run individually, and intentionally introducing a lint violation, formatting deviation, or dead export makes the corresponding check fail.
- Automated: inspect the formatting commit with `git diff <format-commit>^ <format-commit> -w` or `--ignore-all-space` and confirm only formatting changes; `task check` passes both before and after the cleanup commits.
- Manual Firefox: not required for runtime changes, since this feature does not alter extension behaviour; run `task e2e` as the browser smoke check.

## Docs impact

- Tutorial: none.
- How-to: none.
- Reference: update `docs/reference/build-artifacts-and-commands.md` (Taskfile command table, `task check` contents, CI workflow steps) and `AGENTS.md` (commands, formatting workflow, lint/fallow policy).
- Explanation: none.
