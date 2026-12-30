# 014 — Vocabulary history, saved lists, and Anki-compatible export

Status: ready
Phase: 2 — Controls, options, and hover

## Problem / user story

As a Ygana reader, I want Ygana to remember the words I look up, let me curate them into automatic day lists and custom lists, and export them to Anki, so I can collect vocabulary while reading without leaving the page or running a separate study app inside Firefox.

## Acceptance criteria

- [ ] **Lookup history is automatic and local.** On enabled pages, every successful Ygana dictionary lookup records or updates one history entry keyed by `headword + reading`. It captures the primary word entry, falling back to the annotation's combined individual-kanji entries when no word entry exists; individual kanji are never separate history entries. Each entry stores word, reading, meanings, latest hovered timestamp, source page title, source URL, and the latest context sentence. History is on by default and persists locally until the user clears it.
- [ ] **History controls are explicit.** The Flashcards surfaces expose pause-history and clear-history actions. Pausing stops new history entries while keeping existing history and still allowing manual saves. Clearing history removes history only; saved words, lists, and their data remain untouched. History entries remain visible after saving a word and show a saved indicator.
- [ ] **Saving is available from the dictionary tooltip.** The tooltip includes a Save button; only the button is interactive so the tooltip can stay open while the pointer moves to it, and the tooltip still ignores pointer events elsewhere, hides on leave/blur/Escape as before, and never becomes annotatable. Pressing `S` while a Ygana annotation is focused or its tooltip is open also saves. The tooltip shows a clear Saved state after saving.
- [ ] **Saving is one-click and list-aware.** Saving adds the word to the automatic day list for its hover date and optionally to any number of user-selected custom lists. The hover date uses the local calendar date (`YYYY-MM-DD`) for the encounter being saved, so saving an older history entry preserves that encounter's day. Saved words use the latest context sentence and source; dictionary word, reading, and meanings remain as captured, while the user can edit or remove the sentence and source.
- [ ] **Lists are global and many-to-many.** History, saved words, and lists are shared across all sites, with each entry retaining its source title and URL. Day lists are created automatically for days with saved words and disappear when emptied. Custom lists persist even when empty, can be renamed or deleted, and deleting a custom list removes only membership. Deleting a saved word removes it from all lists and saved-word storage while leaving history intact. Removing a word from one list leaves it in other lists.
- [ ] **Duplicate saves are protected.** Saving a `headword + reading` that already exists in saved words shows the existing and incoming context and offers **Keep existing**, **Replace**, and **Cancel**. Keeping the existing context can still add the word to newly selected lists; context is replaced only when the user explicitly chooses Replace. Cancel makes no changes.
- [ ] **Anki export is directly importable.** A UTF-8 TSV export supports the currently selected list or all saved words. It has **no header row** and the fixed column order `Word`, `Reading`, `Meaning`, `Sentence`, `Source`, `Tags`. There is one row per unique saved word in scope; meanings are joined with `; `; the target word in `Sentence` is wrapped in `<b>…</b>`; list names are merged into `Tags`; adjacent lists and duplicate memberships do not create duplicate rows; raw tabs/newlines are removed or normalized so the TSV stays valid. Exporting a single list includes only its words.
- [ ] **Flashcards UI is split into a quick popup surface and a full-page manager.** The popup Flashcards tab becomes the quick surface for recent history, lists, saving, and export with an **Open full manager** action that opens a dedicated Ygana Flashcards extension page in a new tab. The full-page manager provides the complete history grouped by day, list management, saved-word editing/removal, duplicate prompts, pause/clear controls, and export. Both surfaces use the existing Fogged Glass system, explicit Light/Dark themes, visible focus, keyboard operation, and reduced-motion behavior. The options page remains focused on appearance and dictionary settings.
- [ ] **No page reading noise is added.** Saved words are not permanently highlighted or marked on web pages; saved state appears in the tooltip and Ygana's own Flashcards surfaces.
- [ ] **Privacy, storage, and constraints stay honest.** All vocabulary data stays in local browser storage with no network requests, analytics, sync, or new permissions beyond the existing `storage` and `tabs`. Documentation and `PRODUCT.md` are updated to state that Ygana now stores lookup history and source URLs locally, on by default until cleared. No new runtime or build dependencies are added; the build stays offline and Firefox MV3 only.
- [ ] **Tests and docs cover the feature.** Pure logic in `src/core/` covers history deduplication, date/list ownership, duplicate decisions, TSV formatting/escaping, and import-like field expectations; DOM/store tests cover local persistence, pause/clear, membership, edits, and UI behavior; Firefox e2e covers tooltip Save/S-key interaction, duplicate prompt, list creation/membership, history clear preserving saved words, full manager opening, and export output. Relevant docs and `PLAN.md` are updated.

## Out of scope

- In-browser spaced-repetition scheduling, review sessions, grading, streaks, or progress statistics.
- Automatic capture of every lookup without saving, and automatic saving into custom lists.
- Anki `.apkg` generation, bundled Anki note templates, cloze deletions, audio/images, or automatic Anki sync.
- Cloud sync/accounts, remote dictionaries, Chrome support, and cross-device sync.
- Persistent highlighted/saved markers on web pages.
- Kanji-only cards, sentence-only cards, user-configurable underline/list colors, and full editing of dictionary-generated fields.
- History auto-expiry or retention caps; history remains until the user clears it.

## Verification

- Automated: `task check` (typecheck, unit tests, build, lint; only the expected kuromoji `DANGEROUS_EVAL` warning is allowed).
- Automated: `task e2e` (headless Firefox smoke test covering the popup/full-manager surfaces, tooltip save interaction, local persistence, list membership, history clear behavior, duplicate handling, and export output where covered).
- Manual Firefox: `task serve` + `task dev`, then check the fixture and a real Japanese page in light and dark themes. Verify history on/paused/cleared, tooltip Save button and `S` shortcut, duplicate Keep/Replace/Cancel, automatic day lists and custom list rename/delete, saved-word edits/removal, popup quick surface and full manager, Anki TSV import into Anki with HTML fields enabled, keyboard focus, reduced motion, and no page layout shift or persistent page markers.
- Review: verify against the acceptance criteria and `AGENTS.md` invariants, especially tooltip pointer-event behavior, exclusion of `[data-ygana-tooltip]`, local-only storage, offline build, and no new dependencies.

## Docs impact

- Tutorial: add a step-by-step guide or extend the reading workflow with saving words and importing the TSV into Anki.
- How-to: add a how-to for saving words, managing history/lists, and exporting to Anki; update dictionary/tooltip how-to for the Save button and `S` shortcut.
- Reference: document the new local storage keys/schema, history/list limits and clear behavior, TSV column order, and Anki import settings.
- Explanation: update `docs/explanation/architecture-and-privacy.md` and `PRODUCT.md` for local lookup history and source URLs; record the local vocabulary/Anki-export decision and privacy tradeoff in `docs/decisions/` if it changes the durable architecture stance.
- Overview: update `README.md` and the popup Flashcards description; replace planned-state placeholder language only when implemented.
