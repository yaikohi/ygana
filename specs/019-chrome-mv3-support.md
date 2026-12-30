# 019 — Chrome MV3 build target and browser compatibility

Status: done
Phase: 6 — Package, document, and share builds

## Problem / user story

As a Ygana user on desktop Chrome, I want to install and use the same furigana extension in Chrome MV3 with feature parity, so that I do not need a separate fork or browser-specific feature set.

## Acceptance criteria

- [x] Given a clean checkout with dependencies installed, when I run the new Chrome build and package tasks (`task build:chrome`, `task dev:chrome`, `task package:chrome`, plus matching npm scripts), then Chrome output is written to `.output/chrome-mv3/` and `task package:chrome` produces a verified `ygana-<version>-chrome.zip`; existing Firefox defaults and tasks (`task build`, `task dev`, `task package`, `task e2e`, `task check`, `task sign`) keep their current output and behavior. Chrome packaging needs no new runtime dependency or network access.
- [x] Given the generated Chrome manifest, when it is inspected and loaded in Chrome desktop 120+, then it is Manifest V3 with the package version, name, description, `storage` and `tabs` permissions only, action popup, options page, content scripts, and dictionary web-accessible resources matching Firefox behavior; it contains no Gecko-only `browser_specific_settings`/`data_collection_permissions` fields; and its background entrypoint is valid for Chrome MV3. The Firefox manifest continues to use its documented Gecko settings and background script.
- [x] Given the built Chrome extension loaded unpacked from `.output/chrome-mv3/`, all existing Ygana behavior works with parity: static, dynamic, and SPA annotation; hover-only readings and focus behavior; word and kanji dictionary tooltips; tooltip Save/duplicate behavior; local vocabulary history, saved words, Flashcards, and TSV export; appearance/options/popup persistence and live updates; per-site toggle updates across same-host tabs and badges; dictionary assets loaded through the extension URL; and horizontal/vertical reading placement. No Chrome-only UI or storage-schema changes are introduced, and no uncaught extension errors or missing-resource errors occur.
- [x] Given `task check`, it also builds the Chrome extension and validates its manifest and packaged output without requiring a browser binary; `task package:chrome` verifies the Chrome zip and manifest; CI packages and uploads the Chrome zip alongside the existing Firefox artifacts. `web-ext lint` remains Firefox-only, and `task e2e` remains the headless Firefox smoke test and still passes.
- [x] Given a manual Chrome check following the fixture and real-page checklist, the tester records the Chrome version, date, build/package commands, feature checks, loading results, and any console errors in this spec. The check covers loading `.output/chrome-mv3/` unpacked, fixture features, same-host site-toggle propagation, a real Japanese page, dictionary assets, tooltip/vocabulary flows, and vertical text, with no blocking failures.
- [x] Given documentation is updated, `README.md` describes Chrome installation and build/package commands without presenting Chrome as out of scope; the new Chrome install how-to explains unpacked loading and the Chrome zip; `docs/reference/build-artifacts-and-commands.md` lists Chrome commands, output, artifacts, verification, and CI behavior; `docs/explanation/architecture-and-privacy.md` is browser-neutral where appropriate and notes Firefox-only manifest fields; `AGENTS.md` records the Chrome target conventions; and the release docs clarify that AMO/GitHub Release signing remains Firefox-only.

## Out of scope

- Chrome Web Store upload, listing, signing, automated publishing, and Chrome update channels.
- A headless Chrome/Chromium e2e harness or new browser-automation dependency; Chrome verification is manual plus build/manifest/package checks.
- Chrome-only features, separate Chrome UI, storage migrations, or changing existing data keys/version.
- Renaming the npm package, Firefox artifact prefixes, GitHub repository/release URLs, or extension name.
- Chrome mobile/Android support, or guaranteed compatibility with Edge, Brave, Opera, or other Chromium browsers.
- Chrome versions older than 120.
- Changing the tag-driven GitHub Release contents or AMO signing/release workflow in this spec.

## Verification

- Automated: `task check` (includes Chrome build and manifest/package verification), `task package:chrome`, and `task e2e` (Firefox regression).
- Manual Chrome: build with `task build:chrome`, load `.output/chrome-mv3/` unpacked in Chrome 120+ with Developer mode, run `task serve`, and check the fixture, a real Japanese page, site toggle across same-host tabs, popup/options/Flashcards, dictionary tooltips, vocabulary save/export, and vertical text; record the result in this spec. Also load `task package:chrome`'s zip or unpacked output after rebuilding to confirm packaging. Load `.output/chrome-mv3/manifest.json` and verify no Gecko-only keys or missing resources.
- Manual Firefox regression: existing `task serve` + `task dev` fixture check and `task e2e` remain passing; `task package` and manifest verification still produce the existing Firefox artifacts.

Manual Chrome result (2026-12-30): checked Chromium 159.0.8154.112 with the extension loaded unpacked from `.output/chrome-mv3/` and, after `task build:chrome` + `task package:chrome`, with `.output/ygana-0.1.0-chrome.zip` extracted and loaded in a fresh profile. The generated manifest had service worker background, popup/options/content scripts, `storage`/`tabs` permissions, dictionary web-accessible resources, and no `browser_specific_settings`/`data_collection_permissions` fields or missing resources. Fixture checks covered static/dynamic/SPA annotation, exclusions and site-provided ruby, hover-only/focus, vertical `vertical-rl`/`vertical-lr` and mixed text, word/kanji tooltips with bundled dictionary assets loaded through `chrome-extension://` URLs, Save/duplicate/Cancel, local vocabulary history/saved/day list, popup/options live updates, same-host tab toggle and badge propagation, Flashcards, and TSV export (downloaded headerless UTF-8 file matched expected columns). A real Japanese page (`https://ja.wikipedia.org/wiki/日本`) annotated and opened word/kanji tooltips with all dictionary payloads loaded. Console/extension errors: none from Ygana and no failed extension resource requests; the local fixture server lacks `/favicon.ico` (page 404 only), and the Wikipedia page had its own unrelated warning. No blocking failures. Firefox regression: `task e2e` passed and `task package` verified the unchanged Firefox zip/sources/SHA256SUMS artifacts; a separate interactive `task serve` + `task dev` visual check was not repeated.

## Docs impact

- Tutorial: none.
- How-to: add `docs/how-to/install-in-chrome.md` for unpacked loading, Chrome zip use, and build/package commands; update `docs/README.md` index and `docs/how-to/install-from-release.md` if release wording needs a Chrome pointer.
- Reference: update `docs/reference/build-artifacts-and-commands.md` with Chrome tasks, `.output/chrome-mv3/`, `ygana-<version>-chrome.zip`, verification, and CI behavior; update `docs/how-to/cut-a-release.md` to clarify Firefox-only signing/release scope.
- Explanation: update `docs/explanation/architecture-and-privacy.md` for browser-neutral build/API wording and Firefox-only manifest fields.
- Contributor/project docs: update `README.md` and `AGENTS.md` for Chrome commands, target conventions, and verification expectations; link this spec from the Chrome item in `PLAN.md`.
