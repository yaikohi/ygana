# Dictionary data

Ygana's hover/focus tooltip uses an offline KANJIDIC2-derived dictionary bundled with the extension.

## Source and license

- Source: [KANJIDIC2](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) from the Electronic Dictionary Research and Development Group (EDRDG), specifically `kanjidic2.xml.gz`.
- License: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0), https://creativecommons.org/licenses/by-sa/4.0/
- Attribution and modification notice: [`data/KANJIDIC2-NOTICE.md`](../../data/KANJIDIC2-NOTICE.md), packaged with the extension as `data/KANJIDIC2-NOTICE.md`.
- The derived payload and notice are distributed under CC BY-SA 4.0. The extension source code remains under the MIT license in `LICENSE`.

The decision to use KANJIDIC2 is recorded in [ADR 001](../decisions/001-kanjidic2-hover-dictionary.md).

## Payload format and size budget

`data/kanjidic2.json.gz` is gzipped JSON keyed by kanji literal. Each entry contains only the fields the tooltip needs:

```json
{
  "今": { "on": ["コン", "キン"], "kun": ["いま"], "meanings": ["now"] },
  "日": { "on": ["ニチ", "ジツ"], "kun": ["ひ", "-び", "-か"], "meanings": ["day", "sun", "Japan", "counter for days"] }
}
```

- `on` holds KANJIDIC2 `ja_on` readings; `kun` holds `ja_kun` readings. The content script converts them to the configured hiragana or katakana reading script at display time.
- `meanings` holds up to four English meanings; non-English meanings and other KANJIDIC2 fields are omitted.
- The committed payload covers 12,633 kanji entries and is about 281 KB compressed, within the 2 MiB compressed budget. `scripts/verify-artifact.mjs` enforces the 2 MiB limit and requires both the payload and notice in the packaged extension, including during `task package`.

`scripts/build-kanjidic2-data.mjs` regenerates the payload from a local KANJIDIC2 XML or XML gzip file; the source XML itself is not committed and the normal build never downloads it. The WXT module `modules/kanjidic-data.ts` copies the committed payload and notice into the build output under `data/`, and `wxt.config.ts` exposes those paths as web-accessible resources so the content script can fetch them via `browser.runtime.getURL`.

## Lazy loading and offline behavior

The dictionary is not loaded at startup. On the first hover or keyboard focus on a Ygana annotation, the content script fetches the bundled `data/kanjidic2.json.gz` from the extension URL, decompresses it with the browser's `DecompressionStream`, and reuses the parsed dictionary for the rest of the page session. If loading or parsing fails, Ygana logs a safe warning and leaves annotation intact; the next tooltip attempt retries loading.

All dictionary data is local to the extension package. No remote dictionary service, runtime network request, or build-time download is used after `npm install`; the derived payload is committed so builds stay offline and deterministic.

## Tooltip display limits

The tooltip is clamped to the viewport and ignores pointer events so it never intercepts the pointer needed to leave an annotation. It is not scrollable or focusable; if a single annotation produces more entries than fit in the viewport, the excess content is clipped at the viewport height.
