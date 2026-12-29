# 006 — Real-Firefox browser smoke test

Status: done
Phase: 1

> Historical snapshot: this spec records the change as originally completed; current behavior, paths, and commands are documented in `README.md` and `docs/`. Spec 009 moved `test/test.html` to `fixtures/test.html`.

## Problem / user story

As the Ygana maintainer and its feature-team agents, I want a repeatable real-browser smoke test for the built Firefox extension, so DOM, manifest, bundled-dictionary, CSS, and storage behavior can be verified without relying on a human-driven manual checklist for every feature.

## Acceptance criteria

- [x] Given the repository is installed and built, when `task e2e` runs, then it builds the Firefox MV3 extension, starts a local fixture server, launches headless Firefox with the built extension loaded as a temporary add-on, runs the smoke checks, exits successfully on pass or nonzero with a useful failure message, and cleans up Firefox, the server, and temporary profiles afterward.
- [x] Given the built extension loads in Firefox, when the fixture page opens, then the real bundled kuromoji dictionary annotates a static Japanese paragraph with the expected ruby readings and unchanged base text, while existing `<ruby>` and excluded regions (`pre/code`, form fields, `contenteditable`, `translate="no"`, and the page title) remain untouched.
- [x] Given the loaded page changes, when content is dynamically inserted and a SPA-style route/content replacement occurs, then new Japanese content is annotated, excluded updates stay plain text, and repeated processing does not duplicate annotations or change base text; uncaught extension or page errors fail the smoke test.
- [x] Given the options page is opened in Firefox, when a persisted appearance setting is changed there, then the open fixture page updates live without reloading, the setting survives a page reload, and the options page reflects the stored value.
- [x] Given `task e2e` is available, when the check workflow runs on a pull request or `main`, then the required `check` job runs `task e2e` in addition to `task check` and fails if the browser smoke test fails; local docs identify `task e2e` as required for browser-dependent changes while `task check` remains the fast unit/build/lint check.
- [x] Given the implementation is reviewed, then `AGENTS.md`, `README.md`, `PLAN.md`, and `docs/reference/build-artifacts-and-commands.md` document the task, headless Firefox prerequisites, CI behavior, and the boundary between automated smoke coverage and remaining manual visual checks.

## Out of scope

- Chromium or Playwright coverage of the Chrome build; this smoke test targets the Firefox build
- Exhaustive end-to-end coverage of every option combination, toolbar click flow, hover animation, or every page on the web
- Pixel-perfect visual regression, screenshot comparison, font rendering, layout tuning, or accessibility auditing
- Replacing the existing unit/DOM tests, making `task check` depend on Firefox, or testing AMO signing and the release workflow
- Real GitHub or external network fixtures; the test uses only local fixture pages

## Verification

- Automated: `task check` still passes; `task e2e` passes locally in headless Firefox and fails nonzero for a deliberately broken assertion; `check.yml` runs `task e2e` and the required `check` job reflects its result.
- Manual Firefox: not required for the smoke behavior itself; visual styling or layout tuning that the smoke test intentionally does not assert remains a manual Firefox check.
- Completed on 2026-12-29: `task check` and `task e2e` passed locally in headless Firefox 162.0.2; a deliberately broken assertion and injected uncaught page/extension errors failed nonzero with useful messages and left no Firefox, server, or temporary profile behind; `.github/workflows/check.yml` runs `task e2e` in the required `check` job.

## Docs impact

- Tutorial: none
- How-to: none
- Reference: update `docs/reference/build-artifacts-and-commands.md` for `task e2e`, Firefox prerequisites, and the CI `check` workflow step
- Explanation: update `docs/explanation/architecture-and-privacy.md` only if the smoke harness changes the documented testing architecture; update `AGENTS.md` (layout, commands, Definition of Done, Verification), `README.md` (Development), and `PLAN.md` (link this spec from the Phase 1 task)
