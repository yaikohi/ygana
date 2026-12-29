# Ygana Firefox

Firefox MV3 WebExtension that adds `<ruby>` furigana above Japanese kanji on web pages. This is the first target; other browsers may follow in sibling projects.

## Layout

- `extension/` — loadable add-on source (`manifest.json`, `content.js`, vendored kuromoji + dictionary)
- `extension/vendor/` — generated from `node_modules/kuromoji` by `npm run vendor`; do not hand-edit
- `test/test.html` — manual test page with static, dynamic, excluded-node, and existing-ruby cases
- `scripts/` — vendor copy and static test server
- `AGENTS.md` — this file

## Commands

- `npm run vendor` — copy kuromoji browser build and dict into `extension/vendor/`
- `npm run lint` — `web-ext lint --source-dir extension`
- `npm run serve` — serve `test/test.html` at http://localhost:8765/test.html
- `npm run run` — launch Firefox with the add-on (`web-ext run --source-dir extension`)

## Verification

After changes: `npm run lint`. The single `DANGEROUS_EVAL` warning comes from the vendored `kuromoji.js` and is expected; do not "fix" it by editing vendor files. When DOM logic changes, also load the add-on and check `test/test.html`:
static paragraph gets ruby, existing `<ruby>` untouched, `pre/code` and `input` untouched, clicking the button annotates the dynamic paragraph.

## Rules and invariants

- Firefox MV3; no remote scripts or remote fetches (dictionary is bundled).
- Tokenizer: classic `kuromoji` browser build (`node_modules/kuromoji/build/kuromoji.js`), global `kuromoji`, dictionary under `vendor/dict/`, lazy-loaded on pages containing Japanese text.
- Annotate only kanji-bearing tokens; `<rt>` shows hiragana.
- Never modify `script`, `style`, `code`, `pre`, form fields, `ruby/rt`, or `contenteditable`/`translate="no"` subtrees.
- Only rewrite individual text nodes, never `innerHTML`; `WeakSet` prevents double processing.
- Disconnect the `MutationObserver` while mutating and reconnect afterwards; debounce dynamic changes.
- Do not add dependencies unless needed; package installs are recorded in `package.json`.

## Known future work

- Per-site or global toggle (toolbar action + storage).
- Move tokenizer into a background page/messaging to avoid loading the 18 MB dictionary per tab.
- Options for katakana vs hiragana reading display.
