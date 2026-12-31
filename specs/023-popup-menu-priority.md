# 023 — Popup menu priority, vocabulary naming, and safe history clearing

Status: done
Phase: 2 — Controls, options, and hover

## Problem / user story

As a Ygana reader, I want the popup to put the current-site toggle and my vocabulary workflow first, keep rare appearance setup in Options, and protect irreversible history clearing, so that the menu is fast to scan and matches what each label promises.

The priority model is:

- **In context, frequent:** toggle Ygana on this hostname, adjust hover-only readings or reading style, review/save recent words.
- **Occasional setup:** theme, furigana colors, reading script, individual-kanji entries, reset — all belong on the Options page.
- **Management or destructive:** full history, lists, export, and clearing history belong in the full-page Vocabulary manager; clearing history must be confirmed.

## Proposed popup

```text
Ygana                                           Options

Current site
www3.nhk.or.jp                              [switch]
On for this site
Applies to this hostname only. Changes update open tabs.

[ Reading ] [ Vocabulary ]

Reading (default)
  [status / load error when present]
  Preview
  Show readings only on hover or focus  [checkbox]
  Reading style  [ Compact | Comfortable | Large ]
  More appearance settings

Vocabulary
  Vocabulary                    Open vocabulary manager
  [status when present]
  Also add new saves to ...      (only when custom lists exist)
  Recent history
    ...
  [Pause history / Resume history]
  History is paused/recording ... hint
```

## Acceptance criteria

- [x] The popup header keeps the Ygana brand and renames the options link to **Options**; the old global footer **Changes save automatically.** is removed (automatic saving remains). The hostname/site control moves out of the header into a persistent site row above the tabs, with no repeated **Enable on this site** heading.
- [x] The persistent site row is visible on every popup tab and shows **Current site**, the exact hostname, the site switch (`aria-label="Enable Ygana on this site"`), status, and **Applies to this hostname only. Changes update open tabs.** It preserves all existing loading, unsupported-page, error/retry, saving, success, and failed-save rollback states and live regions. Switching tabs never reloads or hides the site row, and Reading/Vocabulary remain usable when the current page is unsupported or the site setting fails to load. Long hostnames wrap without horizontal overflow.
- [x] The tab bar has exactly two tabs, **Reading** and **Vocabulary**, in that order. **Reading** is selected on every popup open; no tab choice is persisted. Existing tab keyboard behavior (ArrowLeft/ArrowRight/Home/End), `role="tab"`/`role="tabpanel"` wiring, focus indication, sliding indicator/sheen, and reduced-motion behavior remain. The old **On/Off**, **Visual**, and **Flashcards** tab labels and panels are removed.
- [x] The **Reading** tab contains only the appearance status/load-error region, the existing preview, the **Show readings only on hover or focus** checkbox, the **Reading style** segmented control (Compact, Comfortable, Large), and a **More appearance settings** button that opens the Options page. Theme, furigana colors, reading script, individual-kanji entries, and reset are no longer in the popup; they remain complete and unchanged on the Options page. The popup still reflects the saved explicit Light/Dark theme and shares the same appearance store: saving the partial Reading form preserves the omitted stored values, live preview/on-page updates still work, failed loads/saves still show **Try again**/rollback feedback, and Options changes or resets are reflected when the popup opens or refreshes.
- [x] Empty status/error regions do not reserve visible space; when a status appears it pushes content without overlaying controls.
- [x] The **Vocabulary** quick surface has this order: header row (`Vocabulary` heading and **Open vocabulary manager** button), status, the conditional **Also add new saves to** custom-list selector, **Recent history** (up to five entries with Saved indicator and Save action), then the **Pause history**/**Resume history** control with its hint. The selector renders only when custom lists exist and does not leave an empty section; selected targets apply to subsequent saves as before. The quick surface no longer renders **Clear history**, a lists summary, or Anki export controls; those remain in the full-page manager.
- [x] In the quick surface, an already-saved history item's primary action is labeled **Update saved word** instead of **Save again** and still opens the existing Keep existing/Replace/Cancel duplicate prompt. New items remain **Save**. **Open vocabulary manager** keeps opening `flashcards.html` in a new tab through the existing manager action.
- [x] User-facing vocabulary naming is consistent: the popup tab and heading use **Vocabulary**, the full-page document title and heading use **Ygana Vocabulary**, the manager action says **Open vocabulary manager**, and quick-save status copy says **Saved to Vocabulary.** Internal route `flashcards.html`, storage key/schema, DOM IDs/data attributes (including `open-flashcards-manager`), and the export filename remain unchanged for compatibility; duplicate prompts, history deduplication, lists, saved-word editing/removal, and TSV format/export behavior are unchanged.
- [x] **Clear history** is removed from the popup quick surface and remains available in the full-page manager with a confirmation dialog matching the existing duplicate-prompt pattern (`role="dialog"`, `aria-modal="true"`, heading/label, initial focus on **Cancel**, Escape cancels, focus returns to the trigger). The dialog explains that clearing removes history only while keeping saved words and lists. Cancel/Escape leaves all data unchanged; confirming calls the existing clear-history operation once, announces the existing success status, and leaves saved words, lists, and their data intact. The manager's clear action uses danger styling; a failure shows the existing error feedback and does not lose data.
- [x] Fogged Glass tokens and components are reused without a new visual system or dependencies. The revised popup has no horizontal overflow at 360px, readable focus-visible states, keyboard operation, and reduced-motion support; no new permissions, storage keys, network requests, or runtime dependencies are added.
- [x] Unit tests cover the two-tab popup, persistent site-row states across tab switches, partial Reading-form saves preserving omitted appearance values, quick-surface order/labels, `Update saved word`, manager naming, and clear-history confirmation/cancel/Escape/failure. Firefox e2e is updated for the two-tab popup, persistent site toggle, Reading quick controls and Options link, Vocabulary quick surface order, `Open vocabulary manager`, and manager clear confirmation, while keeping existing site, appearance, vocabulary, export, and manager coverage. `task check` and `task e2e` pass.
- [x] Documentation, `DESIGN.md`, `PRODUCT.md`, and `README.md` describe the two-tab popup, persistent site row, Options ownership of full appearance settings, Vocabulary naming, manager-only clear/export/lists, and clear confirmation. Manual Firefox and Chrome 120+ checks are recorded in this spec when implemented.

## Out of scope

- New features or settings in the Options page; its appearance/dictionary controls keep their current grouping and behavior.
- Changing storage schema, history/list semantics, duplicate decisions, TSV columns/preview, Anki export behavior, or the `flashcards.html` route.
- Global extension toggle, temporary reveal-all mode, per-site appearance profiles, SRS/study sessions, sync, or remote services.
- Redesigning the full-page manager beyond Vocabulary naming and the clear-history confirmation.

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Manual Firefox: `task serve` + `task dev`; check the fixture page and a non-web page. Confirm the site row persists across Reading/Vocabulary with correct status/rollback and unsupported state; Reading shows only preview, hover-only, reading style, and **More appearance settings**, with saved Light/Dark theme and live preview; Options still owns theme, colors, script, individual kanji, and reset, and changes/reset reflect in the popup; Vocabulary shows recent words first, custom-list targets only when present, **Pause history** last, and **Update saved word**; manager uses **Ygana Vocabulary** and clear-history Cancel/Escape/confirm protects data; keyboard tabs, focus, long hostnames, reduced motion, and no console errors.
- Manual Chrome: load `.output/chrome-mv3/` unpacked in Chrome 120+ (or desktop Chromium 120+ per ADR 004), repeat the popup/Reading/Vocabulary/clear checks, and record browser name and version, commands, checked features, load result, and console errors.

Manual Firefox result (2026-12-31): checked headful Firefox 162.0.2 with `.output/firefox-mv3/` from `task build` installed temporarily in a fresh profile via Marionette, using the local fixture server (`scripts/serve.mjs`, `fixtures/test.html`); `node /tmp/manual-firefox.mjs` exited 0 with no Ygana/browser console or stderr errors. On the fixture (`127.0.0.1`), the popup had the Ygana brand and **Options** link, no old On/Off/Visual/Flashcards labels or footer, and exactly two tabs (**Reading** selected by default, **Vocabulary**). The persistent site row above the tabs showed **Current site**, `127.0.0.1`, the switch with `aria-label="Enable Ygana on this site"`, **On for this site**, and the hostname hint; it persisted on Vocabulary, and the empty status region had zero height. Reading showed only the status region, preview (saved dark theme, Large, `ジョウホウ`), **Show readings only on hover or focus**, **Reading style**, and **More appearance settings**, with no theme/color/script/individual-kanji/reset controls. Toggling the site off removed fixture annotations and showed **Off for this site**, then restored them when toggled on. `about:blank` showed **Not a web page**, hid site controls, showed the unsupported message, and left both tabs usable. The long hostname wrapped in the 330px site row (about 53px high) without horizontal overflow. Vocabulary rendered in order: **Vocabulary** + **Open vocabulary manager**, empty status, conditional **Also add new saves to** selector with `JLPT`, up to five **Recent history** cards with **Saved** badge and **Update saved word**, then **Pause history** controls and hint; no **Clear history**, lists summary, or export. Keyboard ArrowLeft/End moved tab selection, focus, and the sliding indicator, and `ui.prefersReducedMotion=1` reduced transitions to `0.00001s`. The manager showed title/heading **Ygana Vocabulary**, danger-styled **Clear history**, and a dialog with `role="dialog"`, `aria-modal="true"`, heading **Clear history?**, the history-only copy, **Cancel**/**Clear history** actions, and initial focus on **Cancel**; Escape and Cancel left 6 history entries, 1 saved word, and 2 lists intact and returned focus to the trigger; confirm cleared history to 0, kept saved words/lists, showed **History cleared. Saved words and lists were kept.**, and returned focus to the trigger. Options still owned all appearance controls, partial changes saved while preserving omitted stored values, reset restored defaults, a fresh popup reflected the reset, and **More appearance settings** made `options.html` active.

Manual Chrome result (2026-12-31): per [ADR 004](../docs/decisions/004-chromium-equivalence-for-manual-chrome-checks.md), checked desktop Chromium 159.0.8154.112 (no Google Chrome binary present) with `.output/chrome-mv3/` loaded unpacked via `--load-extension` and CDP (`node /tmp/manual-chrome.mjs`, final run exit 0). Ygana 0.1.0 loaded with only `storage`/`tabs` permissions and no page errors; stderr contained only unrelated DBus UPower/portal messages. At a 360px viewport, Reading had the two tabs, **Options**, persistent site row, **Reading** controls, and zero theme/color/script/kanji/reset controls (`scrollWidth == clientWidth == 360`); Vocabulary kept the site row, showed the conditional `JLPT` selector and quick-surface order, had `scrollWidth == clientWidth == 345` with only a vertical scrollbar, and showed no horizontal scrollbar in screenshots. The long hostname wrapped without horizontal overflow (`360/360`), and `about:blank` showed the unsupported state with both tabs usable. ArrowLeft/End keyboard tabbing, reduced-motion transitions (`1e-05s`), and site toggle off/on with storage updates passed. Options loaded saved theme/script/style, partial changes preserved omitted values, reset restored defaults, and the fresh popup reflected Light/`0.62em`/defaults; **More appearance settings** changed the active tab from `popup.html` to `options.html`. The manager showed **Ygana Vocabulary** and the clear dialog with initial focus on Cancel, danger confirm styling, Cancel/Escape data preservation, focus returning to the trigger, and confirm clearing history to 0 while keeping saved words/lists and returning focus to the trigger.

## Docs impact

- Tutorial: update `docs/tutorial/save-words-to-anki.md` for Vocabulary naming, manager-only clear/export, and confirmation.
- How-to: update `docs/how-to/disable-a-site.md`, `docs/how-to/hide-readings-until-hover.md`, `docs/how-to/change-reading-style.md`, `docs/how-to/change-furigana-color.md`, and `docs/how-to/save-words-to-anki.md` for the persistent site row, Reading tab, Options link, Vocabulary surface, and manager-only destructive controls.
- Reference: update `docs/reference/toolbar-and-storage.md` for the popup layout, tab labels, persistent site row, Reading controls, Vocabulary quick surface order, **Ygana Vocabulary** manager, and clear confirmation; keep internal storage/TSV references accurate.
- Explanation: update `docs/explanation/architecture-and-privacy.md`, `PRODUCT.md`, `DESIGN.md` (Tab Bar/Text Button/surface descriptions), and `README.md`; leave ADR 003 as the historical decision record.
- Bookkeeping: mark the spec done and link/update the Phase 2 `PLAN.md` item when implemented.
