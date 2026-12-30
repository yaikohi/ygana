# Architecture and privacy

## Overview

Ygana is a Firefox MV3 extension built with WXT and TypeScript. It has five entrypoints:

- **Background script** (`src/entrypoints/background.ts`): owns the toolbar action badge and title, persists per-site on/off changes requested by the popup in `browser.storage.local`, serializes per-site updates, and broadcasts site-state messages to open tabs matching the exact hostname.
- **Popup** (`src/entrypoints/popup/`): a 360px Fogged Glass surface opened from the toolbar button with **On/Off**, **Visual**, and **Flashcards** tabs and an **All options** link. The On/Off tab reads the active tab URL, shows the current hostname, and toggles the exact hostname through the background script, with optimistic status and rollback on save failure. The Visual tab shares the appearance form and store with the options page; Flashcards mounts the quick vocabulary surface for recent history, lists, saving, pause/clear, export, and **Open full manager**.
- **Content script** (`src/entrypoints/content.ts`): loads the per-site state and appearance settings, lazily loads the tokenizer and the KANJIDIC2/JMdict dictionaries, annotates kanji-bearing text nodes, observes page mutations, manages the hover dictionary tooltip and its Save/duplicate actions, records local lookup history and saved words through `vocabulary` storage, applies the resolved explicit light/dark furigana color, opaque reading backing, and tooltip CSS custom properties via CSS variables and the hover-only display class, and responds to toggle messages for its exact hostname.
- **Flashcards page** (`src/entrypoints/flashcards/`): a dedicated Fogged Glass full-page manager opened in a new tab from the popup's Flashcards surface. It provides the complete history grouped by day, pause/clear, custom list creation/rename/delete, saved-word membership and sentence/source editing/removal, duplicate prompts, and TSV export, sharing the same local `vocabulary` store and theme with the popup.
- **Options page** (`src/entrypoints/options/`): uses the same Fogged Glass shell and shared appearance form to choose explicit Light or Dark theme, light/dark furigana colors, hiragana or katakana readings, hover-only reading visibility, and whether dictionary tooltips show individual kanji entries, saving them to `browser.storage.local`.

Pure decision logic lives in `src/core/` (`kanji.ts`, `annotate.ts`, `tokenizer.ts`, `site-state.ts`, `appearance.ts`, `dictionary.ts` for both KANJIDIC2 and JMdict parsing/lookup, `vocabulary.ts` for history, saved words, lists, duplicate decisions, and TSV formatting, `tooltip-position.ts`). DOM and browser work lives in `src/dom/` (`excluded.ts`, `annotator.ts`, `observer.ts`, `site-store.ts`, `popup.ts`, `appearance-store.ts`, `appearance-form.ts`, `furigana-color.ts`, `hover-only.ts`, `dictionary-loader.ts`, `dictionary-tooltip.ts`, `context-sentence.ts`, `vocabulary-store.ts`, `flashcards.ts`, `download.ts`). The tokenizer is injected into `createAnnotator` so unit tests do not need kuromoji or browser storage.

## Annotation flow

1. The content script starts the observer when the site is enabled and processes existing body content.
2. `collectGroups` walks the DOM, groups adjacent inline text nodes within block boundaries so words split by inline tags keep correct readings, and breaks groups at block boundaries and excluded elements.
3. Only text nodes containing Japanese are grouped. A group with no kanji skips tokenization.
4. The tokenizer is loaded lazily from the bundled dictionary on first use. If loading fails, the next page change retries loading and reprocesses existing content, so a temporary failure recovers without a page reload.
5. `planTextRun` maps kuromoji tokens back onto the original text nodes. Only kanji-bearing tokens with a reading different from the surface get a `<ruby class="ygana-ruby">` wrapper; other tokens stay as plain text. Existing text nodes are replaced individually; `innerHTML` is never rewritten. Ygana's `<ruby>` and `<rt>` elements remain in native ruby layout with explicit layout properties protected from host-page overrides rather than absolutely positioning readings outside the line box, so annotated line boxes expand to reserve vertical space for readings, readings stay above their base text, and blocks without Ygana annotations keep their existing line spacing. Site-provided `<ruby>` elements are untouched by annotation and styling.
6. A `WeakMap` records each text node's last processed value so in-place character-data updates are re-annotated once, while unchanged nodes are skipped.
7. A debounced `MutationObserver` on `document.documentElement` stays connected and collects added nodes and character-data changes while enabled. It remains connected across async tokenizer loads.

## Hover dictionary tooltip

- Ygana's own `<ruby class="ygana-ruby">` elements are focusable with `tabindex="0"`, so keyboard focus can reach them whether or not hover-only mode is enabled. Hovering or focusing one draws a dotted underline beneath its base word without underlining the reading or changing layout. Site-provided `<ruby>` elements are never modified.
- Delegated document listeners handle `pointerover`, `pointerout`, `focusin`, and `focusout` on Ygana rubies, skipping site-provided ruby and any ruby inside an excluded region. They show a designated tooltip element whose first entry is the matching word from JMdict, using the tokenizer's base form (`data-ygana-word`) when available and otherwise the ruby's base text, with readings in the configured reading script and up to four English meanings. When **Show individual kanji entries** is enabled (the default), it then lists each unique kanji in the ruby's base text in text order, using KANJIDIC2 on/kun readings in the configured reading script and up to four English meanings. Missing entries are skipped; the tooltip hides if neither a word entry nor any allowed kanji entry exists.
- The tooltip is a single `position: fixed` element with `pointer-events: none`, `role="tooltip"`, and a `data-ygana-tooltip` marker. Its position is clamped within the viewport, flipping above the ruby when there is not enough room below, without changing page layout or intercepting pointer events needed to leave the ruby. Only the Save button and duplicate-prompt buttons re-enable pointer events and accept focus; the rest of the tooltip remains click-through. It is not scrollable, so content taller than the viewport is clipped.
- The tooltip includes a **Save**/**Saved** button and, for an already saved headword + reading, an inline duplicate prompt showing Existing and Incoming context with **Keep existing**, **Replace**, and **Cancel** buttons. Pressing `S` while an annotation is focused or the tooltip is open saves the active lookup (ignoring editable fields, repeat keys, and modifier combinations). The tooltip hides on pointer leave, focus blur, or Escape. Changing the reading script or the individual-kanji option refreshes a visible tooltip, and vocabulary storage changes refresh the saved state. Disabling the site stops the listeners and annotation and removes the tooltip element; SPA content replacement recreated it on the next hover.
- On first use, `loadWordDictionary` fetches the bundled gzipped `data/jmdict.json.gz` from `browser.runtime.getURL("/data/jmdict.json.gz")`; when individual kanji entries are enabled, `loadKanjiDictionary` fetches `data/kanjidic2.json.gz`. Both are decompressed with `DecompressionStream`, parsed and validated in `src/core/dictionary.ts`, and cached for the page session. Turning individual kanji entries off skips loading KANJIDIC2. A failed load logs a safe warning, keeps any loaded entry available, leaves annotation intact, and retries that dictionary on the next tooltip attempt.

## Exclusions

The following subtrees and tags are never annotated, including when a character-data mutation happens in place inside them:

- Metadata and non-content elements: `head`, `title`, `script`, `style`, `noscript`
- Code and sample elements: `code`, `pre`, `kbd`, `samp`
- Form fields: `input`, `textarea`, `select`, `option`
- Existing ruby and embedded content: `ruby`, `rt`, `rp`, `svg`, `math`
- Ygana's tooltip container: `[data-ygana-tooltip]`
- Editable and untranslated regions: `contenteditable` subtrees and `translate="no"`

The check is ancestor-aware (`closest` on the node or its parent), so text nodes passed directly by the observer are still protected. In particular, Japanese `document.title` updates remain plain text.

## Toolbar popup, storage, and multi-tab consistency

- Clicking the toolbar action opens the popup; the On/Off switch sends a set-site message for the exact hostname's desired state. Store reads and writes are serialized, and background toggle handling is queued so rapid toggles or changes from multiple tabs cannot lose an update or deliver out-of-order broadcasts.
- After a change, the background script updates the badge (`ON`/`OFF`) and title for every open tab whose URL has that exact hostname and sends a site-state message to each of those tabs. Matching content scripts update immediately without reloading; tabs on other hostnames are unaffected.
- Per-site overrides are stored in `browser.storage.local` under `siteOverrides`, an object mapping exact hostnames to booleans. Missing entries mean enabled by default. State survives reloads and Firefox restarts.
- Local vocabulary data is stored under `vocabulary` (`version: 1`, `historyPaused`, `history`, `saved`, and `lists`). It is shared across all sites, on by default, and persists locally until the user clears history or removes saved words/lists. History is deduplicated by headword + reading and keeps the latest context, source title/URL, meanings, reading, and hover timestamp; saving adds a unique saved word with an automatic `day:YYYY-MM-DD` list for its local encounter date and optional custom-list memberships. Duplicate saves require Keep existing, Replace, or Cancel. Pausing stops new history entries while manual saves still work; clearing history removes only history. The content script records lookups and saves from the tooltip, while the popup quick surface and full-page Flashcards manager read and mutate the same local store and stay synchronized through `browser.storage.onChanged`.
- Appearance settings are stored under `appearance` (`theme`, `lightColor`, `darkColor`, `readingScript`, `hoverOnly`, `showIndividualKanji`, plus the current storage `version`) with defaults `light`, `#06c`, `#8ab4f8`, `hiragana`, `true`, and `true`; a legacy `auto` theme migrates to `light`. The selected light/dark theme also drives the popup/options shell's `data-theme`, revealing the shell once settings load (with a fallback timeout if theme initialisation fails). The content script listens for storage changes, updates the `--ygana-furigana-color`, `--ygana-furigana-background`, and `--ygana-tooltip-*` CSS custom properties on `document.documentElement`, and converts existing Ygana `<rt>` readings when `readingScript` changes, so open tabs update without reloading. It does not follow `prefers-color-scheme`. Missing or invalid values fall back to defaults; legacy unversioned hover-only settings migrate to the hover-only default.
- Hover-only mode is applied by toggling the `ygana-hover-only` class on `document.documentElement`; CSS hides `ruby.ygana-ruby rt` with `visibility: hidden` and reveals it on `:hover` or `:focus`. Using `visibility: hidden` keeps the reading's reserved space, so revealing it does not shift layout. Ygana's own `<ruby class="ygana-ruby">` elements always receive `tabindex="0"` so keyboard focus can reach each annotation in either mode and reveal its reading and hover dictionary tooltip; disabling hover-only removes only the class and leaves focusability intact. Site-provided `<ruby>` elements are never selected or modified. Because storage changes update existing annotations, both existing and dynamically added annotations follow the mode live, alongside color and reading-script settings.
- When a site is disabled, existing Ygana-generated `<ruby class="ygana-ruby">` elements are unwrapped to plain text, the observer stops, and the tokenizer is not loaded.

## Permissions

Ygana declares two permissions:

- `storage` — persists the `siteOverrides` map, `appearance` settings, and local `vocabulary` history/saved-word/list data in `browser.storage.local`.
- `tabs` — reads tab URLs for the popup's active tab, computes the exact hostname for the toolbar badge/title, broadcasts toggle updates to every matching open tab, and opens the full-page Flashcards manager in a new tab.

Content scripts match `<all_urls>` so annotation works on arbitrary Japanese pages; no host permissions are requested beyond what content-script matching uses. The kuromoji files and the KANJIDIC2 and JMdict payloads are exposed as web-accessible resources under `dict/*`, `data/kanjidic2.json.gz`, and `data/jmdict.json.gz` so the content script can load them via `browser.runtime.getURL`. The attribution notices are copied into the package but are not web-accessible.

## Privacy and local data

- No analytics, telemetry, accounts, or remote services are used.
- Page text is processed locally in the tab and is never sent anywhere; the extension makes no remote network requests at runtime or build time.
- Popup and options surfaces use the bundled `src/styles/fog.css` token system and inline SVG droplet mark only; they load no remote fonts, images, or stylesheets.
- Ygana stores lookup history and source page titles/URLs locally in `browser.storage.local` under `vocabulary`, on by default until cleared. History is shared across sites and captures word, reading, meanings, hover timestamp, source title, source URL, and context sentence; saved words, day lists, and custom lists are stored locally in the same object. Users can pause history (stopping new entries while keeping existing history and manual saves) or clear history (removing history only while keeping saved words and lists). No vocabulary data is sent anywhere.
- Per-site on/off choices and appearance settings (including `hoverOnly` and `showIndividualKanji`) are also stored locally in `browser.storage.local`.
- The kuromoji dictionary is not committed to git; it is copied from `node_modules/kuromoji/dict` during the build into the extension package, keeping the build offline and deterministic after `npm install`.
- The hover dictionaries are committed KANJIDIC2- and JMdict-derived payloads (`data/kanjidic2.json.gz` and `data/jmdict.json.gz`) with their CC BY-SA 4.0 attribution notices (`data/KANJIDIC2-NOTICE.md` and `data/JMDICT-NOTICE.md`), copied into the package by the WXT build module. They are fetched lazily from the extension package only, never from a remote server, and the source XML files are not needed at build or runtime. See [Dictionary data](../reference/dictionary-data.md).
- The extension declares `data_collection_permissions.required: ["none"]` for Firefox: all history, saved-word, and source data stays local and is never transmitted.

## Known dependency note

`web-ext lint` reports one expected `DANGEROUS_EVAL` warning from the bundled kuromoji dependency. It is accepted; dependency code is not edited to silence it.
