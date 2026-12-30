---
version: 1
slug: "src-entrypoints-options-index-html"
primary_target: "src/entrypoints/options/index.html"
related_targets: ["src/entrypoints/popup/index.html","src/styles/content.css"]
---

## THESIS
Ygana should feel like a quiet window touched by fog: calm, legible, and personal, clearing just enough where you act so reading always stays in focus.

## OWN-WORLD
Fogged Glass borrows from rain on a window and fogged stationery: pale fog ground (#e8efee), night-teal ground (#0c1917), deep ink (#102522 / #e9f4f1), moss accent (#1c5b53), and sea-glass accent (#9ed9cf), with Light and Dark reading themes that keep furigana, body text, and tooltip text opaque and high-contrast (WCAG AA minimum: 4.5:1 body, 3:1 large text and controls). Shared tokens live in src/styles/fog.css. Interface text uses a Japanese-first gothic stack (Hiragino Kaku Gothic ProN, Hiragino Sans, Yu Gothic UI, Meiryo, ui-sans-serif, system-ui, sans-serif) with tabular numerals and system monospace only for hex values. Materials are etched glass, condensation, and wet ink: glass and fog live in the chrome and overlays only, never behind reading text. The one signature move is condensation clearing around the active control and a single damp ripple settling along the tab rail or switch; it is brief, never blocks input, and becomes an instant state change under prefers-reduced-motion.

## STORY
The popup treats the current site as small secondary context, puts On/Off first, then Visual settings, then the planned Flashcards area, and links to the full options page. Menu structure stays flat and standard: standard tabs, standard switches, standard radios, no nested menus and no fake controls for unbuilt features. Turning the site on or off updates storage, the toolbar badge and title, and every open tab for that hostname. Visual settings save automatically to the same local-only appearance store used by the options page and apply live to open tabs. The full options page continues the same fogged-glass chrome around a larger preview, showing how furigana and the dictionary tooltip read on solid surfaces. On-page furigana and the dictionary tooltip stay solid, unobtrusive, and legible over any page, with the tooltip ignoring pointer events and remaining keyboard and Escape accessible.

## FIRST VIEWPORT
The first screen is the 360px popup over a reading page: a quiet glass panel with the Ygana droplet mark and an All options link at the top, a small Current site line, a three-tab rail (On/Off, Visual, Flashcards), and the On/Off panel showing a compact high-contrast switch row with On/Off status and a short hostname-only hint. The active tab carries the single condensation/ripple signature. The background reading context shows solid furigana and a static sample dictionary tooltip so the cross-surface identity is visible without competing with the controls.

## FORM
Chosen form: Fogged Glass, position 1 of 7 in the grounded list (the seed roll dealt candidate 4, Raked Garden, and the user chose the pick card). Seed reference: seed:af1ba49c6eb7f403. Code-led build; the chosen sketch is .impeccable/mocks/decision/model-pick.html, adapted to the confirmed steer: current-site context smaller and less important, Light/Dark themes only, and strong reading contrast.

## FINISH
unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
