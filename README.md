# Ygana

Ygana is a Firefox MV3 WebExtension that adds `<ruby>` furigana above Japanese kanji on web pages. It is built with WXT and TypeScript.

## Install

### From a GitHub Release

1. Open [GitHub Releases](https://github.com/yaikohi/ygana-firefox/releases) and download `ygana-firefox-<version>-firefox.xpi` plus `SHA256SUMS`.
2. Verify the download with `sha256sum -c SHA256SUMS`.
3. In Firefox open `about:addons`, use the gear menu's **Install Add-on From File…**, and select the `.xpi`.

The `.xpi` is signed through AMO's unlisted channel. Updates are manual: install the newer `.xpi` over the existing Ygana; settings are preserved. To uninstall, remove Ygana from `about:addons`. See [Install, update, or uninstall from a release](docs/how-to/install-from-release.md).

### Temporary development install

1. Install the pinned toolchain with `mise install` (Node and Task), or use Node 26 (see `mise.toml`) and npm directly.
2. Install dependencies with `npm install`.
3. Build the extension with `task build` (Firefox) or `task build:chrome` (Chrome).
4. In Firefox open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on…**, and select `.output/firefox-mv3/manifest.json`. Alternatively run `task dev` for a reload-on-change development session.

The package metadata declares the MIT license; see [`LICENSE`](LICENSE).

## Use

- Visit a Japanese page and Ygana adds `<ruby>` readings above kanji-bearing words, in hiragana by default.
- Click the Ygana toolbar button to toggle furigana for the exact hostname of the active tab. The badge shows `ON` or `OFF`, and the button title names the hostname and state.
- Toggling updates every open tab for that exact hostname immediately, including page content, badge, and title. State is stored per exact hostname; `github.com` and `gist.github.com` are independent.
- Open Ygana's options page from Firefox's extension details to choose Auto, Light, or Dark theme, set the light/dark furigana colors, choose whether readings use **Hiragana** (default) or **Katakana**, and optionally enable **Hide readings until hover or keyboard focus**. In hover-only mode, `<rt>` readings stay hidden until you hover the annotated word or Tab to it, then hide again when hover or focus leaves; Ygana's own annotations are focusable in either mode, while site-provided `<ruby>` elements are never modified. Auto follows `prefers-color-scheme`, and open tabs update immediately without reloading, including existing `<rt>` readings when the reading script changes and existing or dynamic annotations when hover-only mode changes. Defaults are `#06c` (light), `#8ab4f8` (dark), `hiragana`, and hover-only off.
- Hover over a Ygana annotation or focus it with Tab to see an offline dictionary tooltip for each unique kanji in its base text, with on/kun readings in your chosen script and up to four English meanings. The tooltip hides on pointer leave, blur, or Escape, stays within the viewport, ignores pointer events, and skips kanji without data. Site-provided `<ruby>` elements and excluded regions never trigger it. See [Look up a kanji](docs/how-to/look-up-kanji.md).
- Ygana leaves excluded content untouched: `script`, `style`, `noscript`, `head`, `title`, `code`, `pre`, `kbd`, `samp`, `textarea`, `input`, `select`, `option`, `ruby`, `rt`, `rp`, `svg`, `math`, `contenteditable`, and `translate="no"` subtrees. Changes inside those regions, including `document.title`, remain plain text.
- If the tokenizer dictionary fails to load, Ygana retries on the next page change and recovers without reloading. A failed hover dictionary load logs a safe warning without breaking annotation and retries on the next tooltip attempt.
- The local manual test page is available with `npm run serve` at <http://localhost:8765/test.html>.

## Privacy and data handling

- Ygana collects no analytics, telemetry, or browsing data.
- No text is sent anywhere and the extension makes no remote network requests.
- The kuromoji dictionary is bundled locally at build time; tokenization happens in the page. The hover dictionary is a committed KANJIDIC2-derived payload with its CC BY-SA 4.0 notice, copied into the package at build time and loaded lazily from the extension on first tooltip; no source XML download or remote request is needed at build or runtime. See [Dictionary data](docs/reference/dictionary-data.md).
- The only stored data is the `siteOverrides` object in `browser.storage.local`, mapping exact hostnames to enabled/disabled booleans, and the `appearance` object holding `theme`, `lightColor`, `darkColor`, `readingScript`, and `hoverOnly`. It stays on your machine and survives reloads and Firefox restarts.
- Permissions: `storage` persists the per-site overrides and appearance settings; `tabs` reads tab URLs for the toolbar badge/title and to update every matching open tab.

See [`docs/explanation/architecture-and-privacy.md`](docs/explanation/architecture-and-privacy.md) for the architecture and privacy model.

## Release and versioning

- `package.json` `version` is the version source of truth; the manifest version is generated by WXT.
- Every release has a matching `CHANGELOG.md` section and an annotated `v<version>` tag.
- Pull requests and `main` run `task check`, `task e2e`, and upload unsigned Firefox build artifacts.
- Pushing a `v<version>` tag runs the Release workflow: validate version/tag/changelog, check, package, sign through AMO unlisted, and publish the GitHub Release with the unsigned zip, signed `.xpi`, sources zip, and `SHA256SUMS`.
- Maintainer steps are in [Cut a release](docs/how-to/cut-a-release.md); commands and artifacts are in [Build artifacts and commands](docs/reference/build-artifacts-and-commands.md).

## Development

`Taskfile.yml` is the canonical local and CI command surface:

- `task check` — typecheck, tests, build, and lint; fast check without Firefox, run before every commit. The one expected `DANGEROUS_EVAL` warning comes from kuromoji.
- `task e2e` — build the extension and run the headless Firefox smoke test against the local fixture; requires a headless-capable Firefox executable on `PATH` (or set `FIREFOX=/path/to/firefox`). Required for browser-dependent changes; covers real dictionary annotations, hover/focus tooltip and bundled hover dictionary loading, dynamic/SPA updates, exclusions, options persistence/live updates, and uncaught errors. It does not assert visual styling or layout, which remain manual Firefox checks.
- `task dev` — WXT dev mode for Firefox with reload-on-change.
- `task build` — production Firefox build to `.output/firefox-mv3/`.
- `task build:chrome` — Chrome build to `.output/chrome-mv3/`.
- `task package` — build, package, verify manifest and archive contents, and write `SHA256SUMS` (alias `task zip`).
- `task verify:artifact` — re-verify packaged artifacts and regenerate checksums.
- `task sign` — sign the packaged extension through AMO unlisted; requires `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET`.
- `task release:validate` and `task release:notes` — validate a release version/tag/changelog and write release notes.
- `task test` / `task typecheck` / `task lint` — individual checks; npm scripts remain implementation details.
- `task serve` — serve `test/test.html` at <http://localhost:8765/test.html>.

Read [`AGENTS.md`](AGENTS.md) for invariants and conventions, [`PLAN.md`](PLAN.md) for the roadmap, [`specs/`](specs/) for feature specs, and [`docs/README.md`](docs/README.md) for user and contributor documentation.
