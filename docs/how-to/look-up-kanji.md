# Look up a kanji

Ygana shows an offline dictionary tooltip for kanji in its own annotations, so you can check readings and English meanings without leaving the page.

1. Open a page where Ygana is enabled.
2. Hover over an annotated word, or press Tab until keyboard focus reaches a Ygana `<ruby class="ygana-ruby">` annotation.
3. The tooltip lists each unique kanji in that annotation in order, with its KANJIDIC2 on and kun readings in your configured reading script and up to four English meanings.
4. Move the pointer away, move focus away, or press Escape to hide the tooltip.

The tooltip stays within the viewport, ignores pointer events so it does not interfere with leaving the annotation, and is not itself annotated. Kanji without dictionary data are skipped. Keyboard focus reaches Ygana's own annotations only; site-provided `<ruby>` elements and excluded regions are never modified and never show the tooltip. Disabling the site or turning annotations off removes the tooltip.

The dictionary is bundled with the extension and loaded lazily on the first tooltip, with no network request. See [Dictionary data](../reference/dictionary-data.md) for the source, license, payload format, and offline build behavior.
