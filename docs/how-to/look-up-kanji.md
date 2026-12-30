# Look up a word or kanji

Ygana shows an offline dictionary tooltip for its own annotations, so you can check word and kanji readings and English meanings without leaving the page.

1. Open a page where Ygana is enabled.
2. Hover over an annotated word, or press Tab until keyboard focus reaches a Ygana `<ruby class="ygana-ruby">` annotation. The base word has a dotted underline while hovered or focused.
3. The first tooltip entry is the matching word from JMdict, with its readings in your configured reading script and up to four English meanings. Inflected words use the tokenizer's base form when available.
4. Below the word entry, the tooltip lists each unique kanji in the annotation in order, with its KANJIDIC2 on and kun readings in your configured reading script and up to four English meanings. Turn off **Show individual kanji entries below the matching word** in Ygana's options to show only the word entry.
5. Move the pointer away, move focus away, or press Escape to hide the tooltip.

The tooltip stays within the viewport, ignores pointer events so it does not interfere with leaving the annotation, and is not itself annotated. Missing word or kanji entries are skipped. Keyboard focus reaches Ygana's own annotations only; site-provided `<ruby>` elements and excluded regions are never modified and never show the tooltip. Disabling the site or turning annotations off removes the tooltip.

Both dictionaries are bundled with the extension and loaded lazily on the first tooltip, with no network request. The kanji entries are only loaded when individual kanji entries are turned on. See [Dictionary data](../reference/dictionary-data.md) for the sources, licenses, payload formats, and offline build behavior.
