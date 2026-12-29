# Ygana

Ygana is a Firefox MV3 WebExtension that adds `<ruby>` furigana above Japanese kanji on web pages. It is built with WXT and TypeScript.

## Install

Development install from a checkout:

1. Install the pinned toolchain with `mise install` (Node and Task), or use Node 26 (see `mise.toml`) and npm directly.
2. Install dependencies with `npm install`.
3. Build the extension with `npm run build` (Firefox) or `npm run build:chrome` (Chrome).
4. In Firefox open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on…**, and select `.output/firefox-mv3/manifest.json`. Alternatively run `npm run dev` for a reload-on-change development session.

The package metadata declares the MIT license; see [`LICENSE`](LICENSE).

## Use

- Visit a Japanese page and Ygana adds `<ruby>` readings above kanji-bearing words, in hiragana by default.
- Click the Ygana toolbar button to toggle furigana for the exact hostname of the active tab. The badge shows `ON` or `OFF`, and the button title names the hostname and state.
- Toggling updates every open tab for that exact hostname immediately, including page content, badge, and title. State is stored per exact hostname; `github.com` and `gist.github.com` are independent.
- Open Ygana's options page from Firefox's extension details to choose Auto, Light, or Dark theme, set the light/dark furigana colors, choose whether readings use **Hiragana** (default) or **Katakana**, and optionally enable **Hide readings until hover or keyboard focus**. In hover-only mode, `<rt>` readings stay hidden until you hover the annotated word or Tab to it, then hide again when hover or focus leaves; Ygana adds and removes focusability only on its own annotations. Auto follows `prefers-color-scheme`, and open tabs update immediately without reloading, including existing `<rt>` readings when the reading script changes and existing or dynamic annotations when hover-only mode changes. Defaults are `#06c` (light), `#8ab4f8` (dark), `hiragana`, and hover-only off.
- Ygana leaves excluded content untouched: `script`, `style`, `noscript`, `head`, `title`, `code`, `pre`, `kbd`, `samp`, `textarea`, `input`, `select`, `option`, `ruby`, `rt`, `rp`, `svg`, `math`, `contenteditable`, and `translate="no"` subtrees. Changes inside those regions, including `document.title`, remain plain text.
- If the dictionary fails to load, Ygana retries on the next page change and recovers without reloading.
- The local manual test page is available with `npm run serve` at <http://localhost:8765/test.html>.

## Privacy and data handling

- Ygana collects no analytics, telemetry, or browsing data.
- No text is sent anywhere and the extension makes no remote network requests.
- The kuromoji dictionary is bundled locally at build time; tokenization happens in the page.
- The only stored data is the `siteOverrides` object in `browser.storage.local`, mapping exact hostnames to enabled/disabled booleans, and the `appearance` object holding `theme`, `lightColor`, `darkColor`, `readingScript`, and `hoverOnly`. It stays on your machine and survives reloads and Firefox restarts.
- Permissions: `storage` persists the per-site overrides and appearance settings; `tabs` reads tab URLs for the toolbar badge/title and to update every matching open tab.

See [`docs/explanation/architecture-and-privacy.md`](docs/explanation/architecture-and-privacy.md) for the architecture and privacy model.

## Development

- `npm run dev` — WXT dev mode for Firefox with reload-on-change.
- `npm run build` — production Firefox build to `.output/firefox-mv3/`.
- `npm run build:chrome` — Chrome build to `.output/chrome-mv3/`.
- `npm run typecheck` — `wxt prepare && tsc --noEmit`.
- `npm run test` — Vitest run.
- `npm run lint` — build plus `web-ext lint`.
- `npm run check` — typecheck, tests, and lint; run before every commit. The one expected `DANGEROUS_EVAL` warning comes from kuromoji.
- `npm run serve` — serve `test/test.html` at <http://localhost:8765/test.html>.

Read [`AGENTS.md`](AGENTS.md) for invariants and conventions, [`PLAN.md`](PLAN.md) for the roadmap, [`specs/`](specs/) for feature specs, and [`docs/README.md`](docs/README.md) for user and contributor documentation.
