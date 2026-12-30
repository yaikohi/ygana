<!-- impeccable:product-schema 1 -->
# Ygana

## Platform
web

## Users
People reading Japanese on the web in desktop Firefox: learners and readers who need furigana as a reading aid without leaving the page. Primary use is sustained reading, not one-off lookups.

## Product Purpose
Ygana adds inline `<ruby>` furigana above Japanese kanji on web pages and offers offline hover/focus dictionary entries, so readers can pronounce and understand kanji-bearing words in place. It toggles per exact hostname, remembers per-site state, and lets users tune theme, furigana colors, reading script, hover-only visibility, and individual-kanji dictionary entries.

## Positioning
A local, privacy-preserving reading aid inside Firefox: furigana and dictionary lookups happen on the page, with no account, telemetry, remote requests, or cloud sync. Unlike site-provided ruby or online dictionary extensions, Ygana works on arbitrary pages with user-controlled per-site toggles and bundled offline dictionaries.

## Operating Context
Users spend time reading Japanese pages (articles, GitHub READMEs and issues, documentation). Ygana's own UI appears in the toolbar button, badge, and title for per-hostname on/off; in the 360px popup opened from the toolbar button with On/Off, Visual, and Flashcards tabs; and in the options page for appearance, readings, and dictionary preferences. The On/Off tab shows the current hostname and site toggle, the Visual tab shares the appearance controls, and the Flashcards tab is an honest planned-state placeholder for flashcard/vocabulary options that are not built yet. Hover/focus tooltips appear inline over page text and must stay out of the reading path. Everything persisted stays in `browser.storage.local` on the user's machine.

## Capabilities and Constraints
- Shipped: kanji-bearing token annotation with ruby readings (hiragana default, katakana option), exclusion of script/style/code/pre/form/ruby/svg/math/contenteditable/translate=no regions, preservation of site-provided ruby, per-exact-hostname toggle stored locally, live updates across open tabs, Fogged Glass 360px popup (On/Off, Visual, and planned-state Flashcards tabs with an All options link), shared Fogged Glass options page, explicit Light/Dark theme shared by popup/options shell and on-page furigana and dictionary tooltips, light/dark furigana colors, hover-only readings, offline JMdict word tooltip plus optional KANJIDIC2 per-kanji entries, preview and reset to defaults, keyboard-accessible controls, reduced-motion support, no-blank-page theme fallback, Firefox MV3 only.
- Planned in `PLAN.md`, not shipped: keyboard shortcuts, temporary reveal-all mode, per-site appearance profiles, vocabulary lists/collections, Anki-compatible export, functional flashcards (the popup Flashcards tab is a planned-state placeholder only), background tokenizer, reading quiz, Nix packaging, Chrome support. Do not present planned features as available.
- Constraints: no analytics, telemetry, or browsing-data collection; no remote scripts or fetches; build stays offline after `npm install`; permissions limited to `storage` and `tabs`; strict TypeScript and plain CSS; no unnecessary dependencies; tooltip and furigana styling must not disturb page layout.

## Brand Commitments
- Calm and unobtrusive: Ygana should recede while reading and keep controls precise, especially inline furigana/tooltips and its own popup/options surfaces.
- Liquid animations referencing raindrops or fog. This is a user-confirmed binding direction; the concrete visual language is to be developed through shape/new-work.

## Evidence on Hand
- The maintainer uses Ygana on Japanese pages and GitHub; `fixtures/test.html` with `task serve` and `task dev` supports manual checks; `task e2e` runs the headless Firefox smoke test; `README.md` documents usage and privacy; `PLAN.md` holds the roadmap and unbuilt features; `DESIGN.md`, `.impeccable/design.json`, and `src/styles/fog.css` hold the Fogged Glass design system and tokens; `src/entrypoints/popup/` and `src/entrypoints/options/` with `src/styles/popup.css` and `src/styles/options.css` hold the shipped Ygana surfaces; `src/styles/content.css` styles inline furigana and the tooltip.
- No synthetic testimonials, benchmark claims, or user research beyond the maintainer's usage.

## Product Principles
- Reading first: the page's Japanese text, furigana, and tooltips take priority over Ygana's own chrome.
- Local and predictable: no network; per-hostname state and appearance settings are explicit and reversible; options preview/save/reset behavior stays clear.
- Calm aids, not interruptions: controls make current state obvious and require minimal attention.
- Keep truth: never claim flashcard/vocabulary features until built; mark planned features clearly.

## Accessibility & Inclusion
- Shipped behavior includes keyboard-focusable Ygana ruby annotations, Tab focus and Escape to dismiss the tooltip, hover-only reveal, keyboard-operable popup tabs and form controls, explicit Light/Dark theme selection, visible focus rings, high-contrast light/dark surfaces, a no-blank-page theme fallback, and `prefers-reduced-motion` support.
- New surfaces must preserve keyboard operation, visible focus, light/dark contrast, and `prefers-reduced-motion`; exact target standard is still to be confirmed.
