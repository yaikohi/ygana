<!-- impeccable:product-schema 1 -->
# Ygana

## Platform
web

## Users
People reading Japanese on the web in desktop Firefox: learners and readers who need furigana as a reading aid without leaving the page. Primary use is sustained reading, not one-off lookups.

## Product Purpose
Ygana adds inline `<ruby>` furigana above Japanese kanji on web pages and offers offline hover/focus dictionary entries, so readers can pronounce and understand kanji-bearing words in place. It toggles per exact hostname, remembers per-site state, and lets users tune theme, furigana colors, reading script, hover-only visibility, and individual-kanji dictionary entries.

## Positioning
A local, privacy-preserving reading aid inside Firefox: furigana, dictionary lookups, vocabulary history, saved lists, and Anki-compatible export happen locally, with no account, telemetry, remote requests, or cloud sync. Ygana stores lookup history and source page titles/URLs locally in Firefox on by default until cleared, and users can pause history or clear it at any time.

## Operating Context
Users spend time reading Japanese pages (articles, GitHub READMEs and issues, documentation). Ygana's own UI appears in the toolbar button, badge, and title for per-hostname on/off; in the 360px popup opened from the toolbar button with a persistent site row above the Reading and Vocabulary tabs; in the dedicated Ygana Vocabulary full-page manager opened in a new tab; and in the options page for appearance, readings, and dictionary preferences. The site row stays visible on every tab with Current site, the exact hostname, site switch, status, and hostname-only hint. The Reading tab is a focused surface for the live preview, hover-only readings, reading style, and More appearance settings; the Vocabulary tab is a quick surface for recent lookup history, saving, conditional custom-list targets, pause/resume, and Open vocabulary manager. Options owns the full appearance settings, and the manager owns full history, lists, export, and confirmed clearing. Hover/focus tooltips appear inline over page text and must stay out of the reading path. Everything persisted—including local lookup history, saved words, lists, per-site state, and appearance settings—stays in `browser.storage.local` on the user's machine.

## Capabilities and Constraints
- Shipped: kanji-bearing token annotation with ruby readings (hiragana default, katakana option), exclusion of script/style/code/pre/form/ruby/svg/math/contenteditable/translate=no regions, preservation of site-provided ruby, per-exact-hostname toggle stored locally, live updates across open tabs, Fogged Glass 360px popup with a persistent site row above two tabs (Reading and Vocabulary) and an Options link; Reading selected every open with preview, hover-only checkbox, Reading style segmented control, and More appearance settings; Vocabulary quick surface ordered as Vocabulary heading with Open vocabulary manager, status, conditional Also add new saves to selector, recent history up to five entries with Saved indicators and Save/Update saved word, and pause/resume with hint, without clear/lists summary/export; full-page Fogged Glass Ygana Vocabulary manager with complete history, lists, saved-word editing/removal, export, and danger-styled clear history behind a confirmation dialog; shared Fogged Glass options page owning theme, furigana colors, reading script, individual-kanji entries, and reset; explicit Light/Dark theme shared by popup/options/vocabulary shells and on-page furigana and dictionary tooltips; light/dark furigana colors; hover-only readings; offline JMdict word tooltip plus optional KANJIDIC2 per-kanji entries; local lookup history (on by default until cleared) with pause and manager-only confirmed clear; tooltip Save button and `S` shortcut; duplicate Keep/Replace/Cancel handling; automatic day lists and persistent custom lists; editable saved-word sentence/source; Anki-compatible UTF-8 TSV export; preview and reset to defaults; keyboard-accessible controls; reduced-motion support; no-blank-page theme fallback; Firefox MV3 only.
- Planned in `PLAN.md`, not shipped: keyboard shortcuts for site toggle/options, temporary reveal-all mode, per-site appearance profiles, in-browser spaced repetition, background tokenizer, reading quiz, Nix packaging, Chrome support. Do not present planned features as available.
- Constraints: no analytics, telemetry, or remote browsing-data collection; lookup history and source page titles/URLs are stored locally in `browser.storage.local` on by default until cleared; no network requests, remote scripts, or fetches; build stays offline after `npm install`; permissions limited to `storage` and `tabs`; strict TypeScript and plain CSS; no unnecessary dependencies; tooltip and furigana styling must not disturb page layout.

## Brand Commitments
- Calm and unobtrusive: Ygana should recede while reading and keep controls precise, especially inline furigana/tooltips and its own popup/options surfaces.
- Liquid animations referencing raindrops or fog. This is a user-confirmed binding direction; the concrete visual language is to be developed through shape/new-work.

## Evidence on Hand
- The maintainer uses Ygana on Japanese pages and GitHub; `fixtures/test.html` with `task serve` and `task dev` supports manual checks; `task e2e` runs the headless Firefox smoke test; `README.md` documents usage and privacy; `PLAN.md` holds the roadmap and unbuilt features; `DESIGN.md`, `.impeccable/design.json`, and `src/styles/fog.css` hold the Fogged Glass design system and tokens; `src/entrypoints/popup/`, `src/entrypoints/flashcards/`, and `src/entrypoints/options/` with `src/styles/popup.css`, `src/styles/flashcards.css`, and `src/styles/options.css` hold the shipped Ygana surfaces; `src/styles/content.css` styles inline furigana and the tooltip; `docs/reference/toolbar-and-storage.md` documents local vocabulary storage and TSV fields.
- No synthetic testimonials, benchmark claims, or user research beyond the maintainer's usage.

## Product Principles
- Reading first: the page's Japanese text, furigana, and tooltips take priority over Ygana's own chrome.
- Local and predictable: no network; per-hostname state, appearance settings, lookup history, saved words, and lists are explicit and reversible; pause/clear and list/saved-word deletion behavior stays clear, and clearing history requires confirmation explaining that only history is removed while saved words and lists remain.
- Calm aids, not interruptions: controls make current state obvious and require minimal attention.
- Keep truth: describe local vocabulary history, saved lists, and TSV export accurately; do not imply spaced repetition, Anki sync, or other out-of-scope features are available.

## Accessibility & Inclusion
- Shipped behavior includes keyboard-focusable Ygana ruby annotations, Tab focus and Escape to dismiss the tooltip, `S` to save while an annotation/tooltip is active, hover-only reveal, keyboard-operable popup tabs, persistent site-row toggle, Reading quick controls, Vocabulary quick surface and Ygana Vocabulary manager, clear-history confirmation dialog with initial Cancel focus and Escape cancel, and form controls, explicit Light/Dark theme selection, visible focus rings, high-contrast light/dark surfaces, a no-blank-page theme fallback, and `prefers-reduced-motion` support.
- New surfaces must preserve keyboard operation, visible focus, light/dark contrast, and `prefers-reduced-motion`; exact target standard is still to be confirmed.
