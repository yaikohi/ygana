# Architecture and privacy

## Overview

Ygana is a Firefox MV3 extension built with WXT and TypeScript. It has three entrypoints:

- **Background script** (`src/entrypoints/background.ts`): owns the toolbar action badge and title, reads and serializes per-site toggle clicks in `browser.storage.local`, and broadcasts toggle messages to open tabs matching the exact hostname.
- **Content script** (`src/entrypoints/content.ts`): loads the per-site state and appearance settings, lazily loads the tokenizer, annotates kanji-bearing text nodes, observes page mutations, applies the resolved furigana color via a CSS custom property and the hover-only display class, and responds to toggle messages for its exact hostname.
- **Options page** (`src/entrypoints/options/`): lets the user choose Auto, Light, or Dark theme, light/dark furigana colors, hiragana or katakana readings, and hover-only reading visibility, saving them to `browser.storage.local`.

Pure decision logic lives in `src/core/` (`kanji.ts`, `annotate.ts`, `tokenizer.ts`, `site-state.ts`, `appearance.ts`). DOM and browser work lives in `src/dom/` (`excluded.ts`, `annotator.ts`, `observer.ts`, `site-store.ts`, `appearance-store.ts`, `appearance-form.ts`, `furigana-color.ts`, `hover-only.ts`). The tokenizer is injected into `createAnnotator` so unit tests do not need kuromoji or browser storage.

## Annotation flow

1. The content script starts the observer when the site is enabled and processes existing body content.
2. `collectGroups` walks the DOM, groups adjacent inline text nodes within block boundaries so words split by inline tags keep correct readings, and breaks groups at block boundaries and excluded elements.
3. Only text nodes containing Japanese are grouped. A group with no kanji skips tokenization.
4. The tokenizer is loaded lazily from the bundled dictionary on first use. If loading fails, the next page change retries loading and reprocesses existing content, so a temporary failure recovers without a page reload.
5. `planTextRun` maps kuromoji tokens back onto the original text nodes. Only kanji-bearing tokens with a reading different from the surface get a `<ruby class="ygana-ruby">` wrapper; other tokens stay as plain text. Existing text nodes are replaced individually; `innerHTML` is never rewritten.
6. A `WeakMap` records each text node's last processed value so in-place character-data updates are re-annotated once, while unchanged nodes are skipped.
7. A debounced `MutationObserver` on `document.documentElement` stays connected and collects added nodes and character-data changes while enabled. It remains connected across async tokenizer loads.

## Exclusions

The following subtrees and tags are never annotated, including when a character-data mutation happens in place inside them:

- Metadata and non-content elements: `head`, `title`, `script`, `style`, `noscript`
- Code and sample elements: `code`, `pre`, `kbd`, `samp`
- Form fields: `input`, `textarea`, `select`, `option`
- Existing ruby and embedded content: `ruby`, `rt`, `rp`, `svg`, `math`
- Editable and untranslated regions: `contenteditable` subtrees and `translate="no"`

The check is ancestor-aware (`closest` on the node or its parent), so text nodes passed directly by the observer are still protected. In particular, Japanese `document.title` updates remain plain text.

## Toolbar toggle, storage, and multi-tab consistency

- Clicking the toolbar action toggles the exact hostname's state. Store reads and writes are serialized, and background toggle handling is queued so rapid clicks or clicks from multiple tabs cannot lose an update or deliver out-of-order broadcasts.
- After a toggle, the background script updates the badge (`ON`/`OFF`) and title for every open tab whose URL has that exact hostname and sends a site-state message to each of those tabs. Matching content scripts update immediately without reloading; tabs on other hostnames are unaffected.
- Per-site overrides are stored in `browser.storage.local` under `siteOverrides`, an object mapping exact hostnames to booleans. Missing entries mean enabled by default. State survives reloads and Firefox restarts.
- Appearance settings are stored under `appearance` (`theme`, `lightColor`, `darkColor`, `readingScript`, `hoverOnly`) with defaults Auto, `#06c`, `#8ab4f8`, `hiragana`, and `false`. The content script listens for storage changes and `prefers-color-scheme` changes, updating the `--ygana-furigana-color` CSS custom property on `document.documentElement` and converting existing Ygana `<rt>` readings when `readingScript` changes, so open tabs update without reloading. Missing or invalid values fall back to defaults.
- Hover-only mode is applied by toggling the `ygana-hover-only` class on `document.documentElement`; CSS hides `ruby.ygana-ruby rt` with `visibility: hidden` and reveals it on `:hover` or `:focus`. While enabled, Ygana adds `tabindex="0"` to its own `<ruby class="ygana-ruby">` elements (existing and newly created) so keyboard focus can reach each annotation and reveal its reading; disabling the mode removes the class and those focus attributes. Site-provided `<ruby>` elements are never selected or modified. Because new ruby creation checks the current mode and storage changes update existing annotations, both existing and dynamically added annotations follow the mode live, alongside color and reading-script settings.
- When a site is disabled, existing Ygana-generated `<ruby class="ygana-ruby">` elements are unwrapped to plain text, the observer stops, and the tokenizer is not loaded.

## Permissions

Ygana declares two permissions:

- `storage` — persists the `siteOverrides` map and `appearance` settings in `browser.storage.local`.
- `tabs` — reads tab URLs to compute the exact hostname for the toolbar badge/title and to broadcast toggle updates to every matching open tab.

Content scripts match `<all_urls>` so annotation works on arbitrary Japanese pages; no host permissions are requested beyond what content-script matching uses. The dictionary files are exposed as web-accessible resources under `dict/*` so the content script can load them via `browser.runtime.getURL`.

## Privacy and local data

- No analytics, telemetry, accounts, or remote services are used.
- Page text is processed locally in the tab and is never sent anywhere; the extension makes no remote network requests at runtime or build time.
- No browsing history is stored. The only persisted data is the user's per-site on/off choices and appearance settings (including `hoverOnly`) in `browser.storage.local`.
- The kuromoji dictionary is not committed to git; it is copied from `node_modules/kuromoji/dict` during the build into the extension package, keeping the build offline and deterministic after `npm install`.
- The extension declares `data_collection_permissions.required: ["none"]` for Firefox.

## Known dependency note

`web-ext lint` reports one expected `DANGEROUS_EVAL` warning from the bundled kuromoji dependency. It is accepted; dependency code is not edited to silence it.
