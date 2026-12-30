# Toolbar action, options, and storage

## Toolbar action and popup

- Ygana adds one toolbar button that opens a 360px popup. The popup and options page share the Fogged Glass token set, keyboard-visible focus rings, and reduced-motion handling.
- The popup header shows the Ygana brand, an **All options** link to the full options page, and the active tab's hostname under **Current site**. Three tabs follow: **On/Off**, **Visual**, and **Flashcards**.
- **On/Off** contains a switch for the active tab's exact hostname. Unsupported non-`http`/`https` pages show an explanation instead of a switch. If the current tab or stored setting cannot be read, the tab explains the problem and offers **Try again**; a failed save restores the switch and announces an error so the toggle can be retried. Toggling updates every open tab for that exact hostname immediately without reloading: page content, badge, title, and the popup's status all reflect the stored state. Broadcasts are serialized with store updates, so rapid toggles or changes from multiple tabs on the same hostname do not lose an update or leave pages inconsistent with storage.
- **Visual** embeds the same appearance controls as the options page: theme, light/dark furigana colors, reading script, hover-only readings, individual-kanji entries, live preview, and **Reset appearance**. It loads and saves from the same local appearance store; a failed load keeps defaults visible with **Try again**, and a failed save restores the last saved values and announces an error.
- **Flashcards** states that flashcards are planned for Ygana and exposes no fake controls.
- The badge shows `ON` for enabled sites and `OFF` for disabled sites. The button title includes the hostname and current state, for example `Ygana is ON for github.com` or `Ygana is OFF for github.com`.

## Options page

Ygana has an options page reachable from the popup's **All options** link or from Firefox's extension details (**Preferences**/`Options` in `about:addons`, or **Options** in `about:debugging`).

The page uses the same Fogged Glass shell and is grouped into **Appearance on web pages** (Preview, Theme, and Furigana colors), **Readings** (Reading script and Reading visibility), and **Dictionary** (Dictionary tooltip), with a live **Preview** and a **Reset to defaults** button. If theme initialisation fails, the page reveals its content with defaults after a short fallback timeout instead of staying hidden.

- **Preview**: always shows readings, even when hover-only is enabled, and updates with theme, colors, reading script, and visibility settings.
- **Theme**: explicit `Light` or `Dark` (default `Light`). The selected theme applies to the popup/options shell and on-page furigana and dictionary tooltip surfaces; it does not follow `prefers-color-scheme`.
- **Furigana colors**: native color inputs for **Light theme furigana color** and **Dark theme furigana color**, with hex readouts beside them. Readings use an opaque backing matched to the selected light or dark theme. The on-page dictionary tooltip uses an opaque theme surface (`#f7fbfa` in light, `#10201e` in dark) with high-contrast text.
- **Reading script**: `Hiragana` (default) or `Katakana` for furigana readings.
- **Reading visibility**: **Show readings only on hover or focus** (on by default). When enabled, Ygana `<rt>` readings are visually hidden with `visibility: hidden` until the annotated `<ruby>` is hovered or receives keyboard focus, so hidden readings keep their reserved line space and revealing one does not shift layout. Ygana's own `<ruby class="ygana-ruby">` elements are focusable with `tabindex="0"` so keyboard focus can reach them and show the hover dictionary tooltip; site-provided `<ruby>` elements are never modified. Moving the pointer or keyboard focus away hides the reading again without changing base text or duplicating annotations. Ygana annotations stay in native ruby flow so annotated line boxes reserve vertical space for readings; blocks without Ygana annotations keep their existing line spacing.
- **Dictionary tooltip**: **Show individual kanji entries below the matching word** (on by default). The tooltip always shows the matching word entry first when data exists; turn this off to show only the word entry and skip loading KANJIDIC2.
- **Reset to defaults**: restores all appearance and reading settings to their defaults.
- Changes save automatically to `browser.storage.local` and update open tabs immediately without reloading. The status line announces saving, saved, and reset states; a failed save rolls back to the last saved values and announces an error, while a failed load keeps defaults visible and offers **Try again**. Changing the reading script updates existing Ygana `<rt>` readings and later dynamic annotations; site-provided `<ruby>` elements are untouched. Hover-only mode applies to existing and later dynamic Ygana annotations and works together with color and reading-script changes. Toggling individual kanji entries refreshes a visible dictionary tooltip live.

## Storage

### Appearance

Appearance settings are stored in `browser.storage.local` under the key `appearance`.

- Value: an object with `theme`, `lightColor`, `darkColor`, `readingScript`, `hoverOnly`, `showIndividualKanji`, and `version`, for example `{ "theme": "light", "lightColor": "#06c", "darkColor": "#8ab4f8", "readingScript": "hiragana", "hoverOnly": true, "showIndividualKanji": true, "version": 2 }`.
- `theme` is `light` or `dark` (default `light`). A legacy stored value of `auto` is migrated to `light` on load.
- Colors are hex strings accepted by native color inputs (`#rgb` or `#rrggbb`).
- `readingScript` is `hiragana` or `katakana`.
- `hoverOnly` is a boolean: `true` (default) hides `<rt>` until hover or keyboard focus; `false` keeps readings always visible. Saved settings include `version: 2`; legacy settings without a version ignore their old `hoverOnly` value and receive the new hover-only default on load until the next save.
- `showIndividualKanji` is a boolean: `true` shows optional per-kanji entries below the word entry, `false` shows only the matching word entry.
- Defaults when nothing is stored: `theme: "light"`, `lightColor: "#06c"`, `darkColor: "#8ab4f8"`, `readingScript: "hiragana"`, `hoverOnly: true`, `showIndividualKanji: true`.
- Missing or invalid fields fall back to their defaults individually, including non-boolean `hoverOnly` and `showIndividualKanji`.
- The selected theme is explicit: Ygana does not follow `prefers-color-scheme`. It controls the popup/options shell (`data-theme`) and sets the on-page furigana color, opaque theme-matched reading backing, and dictionary tooltip CSS custom properties (`--ygana-furigana-*`, `--ygana-tooltip-*`) without a reload. The light tooltip uses `#f7fbfa` background, `#102522` text, and `#5e817a` border; the dark tooltip uses `#10201e` background, `#ecf6f3` text, and `#6b8f88` border.
- Open tabs update immediately when appearance settings change and keep the stored values across reloads and Firefox restarts. Changing `readingScript` updates existing Ygana `<rt>` readings without reloading and does not affect existing site-provided `<ruby>` elements. Changing `hoverOnly` updates open tabs immediately, including existing and later dynamic annotations; disabling it restores always-visible readings. Changing `showIndividualKanji` refreshes a visible dictionary tooltip and skips KANJIDIC2 loading when disabled. Ygana rubies remain focusable in either mode so keyboard users can open the hover dictionary tooltip.

### Per-site overrides

Per-site overrides are stored in `browser.storage.local` under the key `siteOverrides`.

- Value: an object mapping exact hostnames to booleans, for example `{ "github.com": false, "gist.github.com": true }`.
- A missing hostname entry means the site is enabled by default.
- Hostnames are compared exactly; there is no subdomain inheritance, path rule, or port-specific rule.
- The stored state survives page reloads and Firefox restarts.

## Behaviour while disabled

- Existing Ygana-generated `<ruby class="ygana-ruby">` elements are unwrapped back to plain text.
- No annotation runs, the tokenizer is not loaded, and no page observer runs until the site is enabled again.

## Exclusions and recovery

- Ygana never annotates `script`, `style`, `noscript`, `head`, `title`, `code`, `pre`, `kbd`, `samp`, `textarea`, `input`, `select`, `option`, `ruby`, `rt`, `rp`, `svg`, `math`, `contenteditable`, or `translate="no"` subtrees, including character-data mutations inside them. Japanese `document.title` updates stay plain text.
- If the tokenizer fails to load once, Ygana retries when more page content appears and recovers annotation (including previously failed content) without a page reload.
- Existing `<ruby>` elements are never modified or removed.

## Permissions

- `storage` persists the per-site overrides and appearance settings.
- `tabs` reads tab URLs for the active tab in the popup, the toolbar badge and title, and broadcasts toggle updates to every open tab matching the exact hostname.
