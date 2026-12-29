# Hide readings until hover or focus

Ygana can keep furigana out of the way until you need a reading. By default readings are always visible.

1. Open Ygana's options page from Firefox:
   - Open `about:addons`, select **Ygana**, and choose **Preferences** (or **Options**), or
   - Open `about:debugging#/runtime/this-firefox`, find Ygana, and choose **Options**.
2. Under **Reading visibility**, select **Hide readings until hover or keyboard focus**.
3. Changes save automatically. Readings in open tabs hide immediately without reloading, including annotations added later.
4. Hover over an annotated word, or reach it with the Tab key, to reveal its reading. Moving the pointer away or moving keyboard focus away hides it again.

Keyboard focus reaches only Ygana's own annotations: Ygana makes its `<ruby class="ygana-ruby">` elements focusable with `tabindex="0"` in both normal and hover-only modes, while site-provided `<ruby>` elements are never modified and the base page text is unchanged. In hover-only mode, focusing an annotation also shows its hover dictionary tooltip; pressing Escape hides the tooltip without hiding a focused reading. Color and reading-script options continue to work with the mode.

The setting is stored locally as `hoverOnly` inside the `appearance` object and survives page reloads and Firefox restarts. Turning it off restores always-visible readings. See [Toolbar action and storage](../reference/toolbar-and-storage.md) for the storage schema and defaults.
