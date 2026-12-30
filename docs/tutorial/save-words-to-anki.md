# Save words while reading and import them into Anki

This walkthrough takes you from reading a page with Ygana to a saved vocabulary list and an Anki-ready TSV file. All vocabulary data stays local in Firefox.

1. **Open a Japanese page where Ygana is enabled.** Run `task serve` and open <http://localhost:8765/test.html>, or use any Japanese page with readings visible.
2. **Look up a word.** Hover over a Ygana annotation (or press Tab until one is focused). The dictionary tooltip opens with the word entry and optional kanji entries. The lookup is recorded in local history.
3. **Save it.** Click **Save** in the tooltip, or press `S` while the annotation is focused or the tooltip is open. The button changes to **Saved**, and a day list for today's local date (`YYYY-MM-DD`) receives the word.
4. **Try a duplicate.** Move to another annotated word and save it. Hover the first word again and press `S` or click **Saved**/**Save** to save again; Ygana shows Existing and Incoming context with **Keep existing**, **Replace**, and **Cancel**. Choose **Keep existing** to keep the stored context.
5. **Open the quick surface.** Click the Ygana toolbar button and choose **Flashcards**. Recent lookups appear with **Saved** indicators, along with **Pause history**, **Clear history**, custom-list targets, and export controls.
6. **Open the full manager.** Click **Open full manager**. A new tab opens the dedicated Ygana Flashcards page with history grouped by day, saved-word cards, and list management.
7. **Organize the word.** Under **Lists**, create a custom list such as `JLPT`, then tick its checkbox on a saved-word card. Rename or delete custom lists as needed; automatic day lists disappear when emptied. Edit **Sentence**, **Source title**, or **Source URL** if you want different context, then click **Save context**.
8. **Export the TSV.** Choose **All saved words** (or a single list) and click **Export TSV**. The preview shows the generated rows and Firefox downloads `ygana-flashcards.tsv`.
9. **Import into Anki.** In Anki desktop, use File → Import, select `ygana-flashcards.tsv`, choose Tab as the separator, and map the six headerless columns in order: Word, Reading, Meaning, Sentence, Source, Tags. Enable HTML in fields so the bold target word in Sentence renders correctly.

To stop recording new lookups later, return to either Flashcards surface and click **Pause history**. **Clear history** removes history without touching your saved words or lists. For details and edge cases, see [Manage vocabulary history, lists, and Anki export](../how-to/save-words-to-anki.md) and [Toolbar action, options, and storage](../reference/toolbar-and-storage.md#vocabulary).
