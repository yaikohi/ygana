# 010 — Configuration and documentation audit fixes

Status: done
Phase: Phase 6 — Package, document, and share builds

## Problem / user story

As a maintainer, I want the extension configuration, release workflow, README, and documentation to match what the extension actually does, so the release instructions work, packaging verification catches manifest drift, and contributors see one accurate command surface.

## Acceptance criteria

- [x] `docs/how-to/cut-a-release.md` no longer instructs a direct `git push origin main`. It documents preparing the version and changelog on a branch, merging through a pull request after the required `check`, then creating and pushing the annotated `vX.Y.Z` tag from the merged `main`. The release-skills and manual instructions agree with this flow.
- [x] `.github/workflows/release.yml` runs `task e2e` after `task check` and before `task package` and signing. The release guide lists the matching local validation and workflow steps.
- [x] `scripts/verify-artifact.mjs` rejects a packaged manifest unless it has Manifest V3, name `Ygana`, the package version, Gecko id `ygana@ygana.local`, `strict_min_version` `142.0`, `data_collection_permissions.required` exactly `["none"]`, permissions exactly `["storage", "tabs"]`, background script `background.js`, `options_ui.page` `options.html` with `open_in_tab: true`, and a content script matching `<all_urls>` at `document_idle` with `content-scripts/content.js` and `content-scripts/content.css`. It also checks that web-accessible resources include `dict/*`, `data/kanjidic2.json.gz`, and `data/jmdict.json.gz` and exclude the dictionary notice files. `task package` and `task verify:artifact` pass with the current build.
- [x] `docs/reference/dictionary-data.md` states the correct word payload entry count, `36,546`, while the kanji payload remains `12,633`; the stated compressed sizes remain `852,049` and `281,327` bytes.
- [x] Current operational instructions in `README.md`, `AGENTS.md`, `PLAN.md`, and `docs/reference/build-artifacts-and-commands.md` use `task ...` instead of `npm run ...`. Remove the `npm run check` fallback in `AGENTS.md` and update current-instruction references to `npm run serve`, `npm run dev`, `npm run check`, `npm run lint`, and `npm run build`. Historical completed specs remain snapshots.
- [x] The untested Chrome target is removed from the current command surface: `build:chrome` is removed from `package.json` and `Taskfile.yml`, and command references are removed from `AGENTS.md`, `README.md` (if present), and `docs/reference/build-artifacts-and-commands.md`. The `PLAN.md` Later/backlog Chrome item no longer references the removed command.
- [x] `AGENTS.md` no longer hardcodes version `0.1.0`; it states that the manifest version comes from `package.json`.
- [x] Web-accessible resources expose only runtime-fetched dictionary assets: `dict/*`, `data/kanjidic2.json.gz`, and `data/jmdict.json.gz`. The two notice files remain copied into the extension and package but are not web-accessible. `modules/dictionary-assets.ts` distinguishes all copied dictionary files from the subset exposed to pages, and `wxt.config.ts` uses that subset.
- [x] The `docs/README.md` lookup how-to label reads “Look up a word or kanji”, matching the page title and behavior.
- [x] Specification bookkeeping is current: `specs/README.md` lists `009 — Repository structure cleanup` under Completed and `010` with its current status, and `PLAN.md` links this spec from its Phase 6 item. The spec status is updated when complete.

## Out of scope

- Implementing Chrome support, a Chrome manifest transform, or Chrome tests.
- Creating a real release tag, signing with AMO, publishing artifacts, or changing GitHub repository secrets or branch-protection settings.
- Changing release-skills itself outside this repository's release guide.
- Changing dictionary payload contents or regenerating dictionary data.
- Rewriting historical completed specs that describe old commands or paths.
- Adding new runtime extension features or options.

## Verification

- Automated: `task check`, `task e2e`, `task package`, and `task verify:artifact`.
- The e2e run covers extension loading and dictionary tooltip loading after the web-accessible resource change; packaging checks the manifest verifier and checksums.
- Inspect the generated `.output/firefox-mv3/manifest.json` to confirm the web-accessible resource list and manifest invariants.
- Manual Firefox: not required; no visual or layout behavior changes.

## Docs impact

- Tutorial: none.
- How-to: update `docs/how-to/cut-a-release.md`.
- Reference: update `docs/reference/dictionary-data.md` and `docs/reference/build-artifacts-and-commands.md`.
- Explanation: align any current command or asset references if found; the architecture and privacy model stays unchanged.
- Also update `README.md`, `docs/README.md`, `AGENTS.md`, `PLAN.md`, `specs/README.md`, and this spec’s status.
