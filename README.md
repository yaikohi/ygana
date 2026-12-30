# Ygana

Ygana is a Firefox MV3 WebExtension that adds `<ruby>` furigana above Japanese kanji on web pages. It is built with WXT and TypeScript.

## Install

Releases are published on [GitHub Releases](https://github.com/yaikohi/ygana-firefox/releases). For download verification, installation, update, and uninstall steps, follow [Install, update, or uninstall from a release](docs/how-to/install-from-release.md); the canonical release file list and artifact definitions live in [Build artifacts and commands](docs/reference/build-artifacts-and-commands.md#artifacts).

For a temporary development install, run `mise install` (Node and Task, or see `mise.toml`) and `npm install`, build with `task build`, and load `.output/firefox-mv3/manifest.json` from `about:debugging#/runtime/this-firefox`. `task dev` starts a reload-on-change session, and `task install` opens your default profile with the current build installed temporarily. See [Taskfile commands](docs/reference/build-artifacts-and-commands.md#taskfile-commands).

The package metadata declares the MIT license; see [`LICENSE`](LICENSE).

## Use

- Visit a Japanese page and Ygana adds `<ruby>` readings above kanji-bearing words, in hiragana by default.
- Click the Ygana toolbar button to open the 360px Fogged Glass popup. The **On/Off** tab shows the current hostname and toggles furigana for that exact hostname; the badge shows `ON` or `OFF`, and the button title names the hostname and state. **All options** opens the full options page. The **Visual** tab edits appearance with a live preview, and **Flashcards** states that flashcards are planned without exposing controls.
- Toggling updates every open tab for that exact hostname immediately, including page content, badge, title, and popup status. State is stored per exact hostname; `github.com` and `gist.github.com` are independent.
- Open Ygana's controls from the popup **Visual** tab or the full options page (also reachable from Firefox's extension details) to choose an explicit **Light** or **Dark** theme, set the light/dark furigana colors, choose whether readings use **Hiragana** (default) or **Katakana**, use **Show readings only on hover or focus** (on by default), and choose whether dictionary tooltips show **Show individual kanji entries below the matching word** (on by default). The options page groups **Appearance on web pages**, **Readings**, and **Dictionary** controls, includes a live **Preview** that always shows readings, and offers **Reset to defaults**; the popup exposes the same shared appearance form and **Reset appearance**. In hover-only mode, `<rt>` readings stay hidden until you hover the annotated word or Tab to it, then hide again when hover or focus leaves; the annotated word has a dotted underline while hovered or focused (distinct from hyperlinks). Ygana's own annotations are focusable in either mode, while site-provided `<ruby>` elements are never modified. Ygana protects its native ruby layout from host-page CSS so readings stay above their base text. The chosen theme applies to the popup/options shell and to on-page furigana and dictionary tooltip surfaces; Ygana does not follow `prefers-color-scheme`. Open tabs update immediately without reloading, including existing `<rt>` readings when the reading script changes, existing or dynamic annotations when hover-only mode changes, and a visible dictionary tooltip when the individual-kanji setting changes. Defaults are `light`, `#06c` (light), `#8ab4f8` (dark), `hiragana`, hover-only on, and individual kanji entries on.
- Hover over a Ygana annotation or focus it with Tab to see an offline dictionary tooltip. The first entry is the matching word from JMdict, using the tokenizer's base form for inflected words, with readings in your chosen script and up to four English meanings. When individual kanji entries are enabled, each unique kanji in the ruby's base text follows with KANJIDIC2 on/kun readings and up to four English meanings. The tooltip hides on pointer leave, blur, or Escape, stays within the viewport, ignores pointer events, and skips missing entries. Site-provided `<ruby>` elements and excluded regions never trigger it. See [Look up a word or kanji](docs/how-to/look-up-kanji.md).
- Ygana leaves excluded content untouched: `script`, `style`, `noscript`, `head`, `title`, `code`, `pre`, `kbd`, `samp`, `textarea`, `input`, `select`, `option`, `ruby`, `rt`, `rp`, `svg`, `math`, `contenteditable`, and `translate="no"` subtrees. Changes inside those regions, including `document.title`, remain plain text.
- If the tokenizer dictionary fails to load, Ygana retries on the next page change and recovers without reloading. A failed hover dictionary load logs a safe warning without breaking annotation and retries the failed dictionary on the next tooltip attempt.
- The local manual test page is available with `task serve` at <http://localhost:8765/test.html>.

## Privacy and data handling

- Ygana collects no analytics, telemetry, or browsing data.
- No text is sent anywhere and the extension makes no remote network requests.
- The kuromoji dictionary is bundled locally at build time; tokenization happens in the page. The hover dictionaries are committed KANJIDIC2- and JMdict-derived payloads with their CC BY-SA 4.0 notices, copied into the package at build time and loaded lazily from the extension on first tooltip; no source XML download or remote request is needed at build or runtime. See [Dictionary data](docs/reference/dictionary-data.md).
- The only stored data is the `siteOverrides` object in `browser.storage.local`, mapping exact hostnames to enabled/disabled booleans, and the `appearance` object holding `theme`, `lightColor`, `darkColor`, `readingScript`, `hoverOnly`, `showIndividualKanji`, and the storage `version`. It stays on your machine and survives reloads and Firefox restarts.
- Permissions: `storage` persists the per-site overrides and appearance settings; `tabs` reads tab URLs for the toolbar badge/title and to update every matching open tab.

See [`docs/explanation/architecture-and-privacy.md`](docs/explanation/architecture-and-privacy.md) for the architecture and privacy model.

## Release and versioning

`package.json` `version` is the version source of truth and WXT generates the manifest version. Every release has a matching `CHANGELOG.md` section and an annotated `v<version>` tag; the tag-triggered workflow validates, builds, signs, and publishes the release. Maintainer steps are in [Cut a release](docs/how-to/cut-a-release.md); the artifact list, command reference, and CI workflows are in [Build artifacts and commands](docs/reference/build-artifacts-and-commands.md).

## Development

`Taskfile.yml` is the canonical local and CI command surface. After `mise install` and `npm install`, run `task check` before every commit and `task e2e` for browser-dependent changes; `task serve` serves `fixtures/test.html` at <http://localhost:8765/test.html>. The full command table, e2e details, artifact definitions, and CI workflows are in [Build artifacts and commands](docs/reference/build-artifacts-and-commands.md).

Read [`AGENTS.md`](AGENTS.md) for invariants and conventions, [`PLAN.md`](PLAN.md) for the roadmap, [`specs/`](specs/) for feature specs, and [`docs/README.md`](docs/README.md) for user and contributor documentation.
