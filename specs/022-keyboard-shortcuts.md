# 022 — Keyboard shortcuts for site toggle and options

Status: done
Phase: 2 — Controls, options, and hover

## Problem / user story

As a Ygana user, I want to toggle Ygana on the current site and open its options from the keyboard, so that I can control readings without reaching for the toolbar popup.

## Acceptance criteria

- [x] The manifest declares two user-rebindable commands through WXT `commands`: `toggle-site` ("Toggle Ygana on the current site", default `Alt+Shift+Y`) and `open-options` ("Open Ygana options", default `Alt+Shift+O`), in both Firefox and Chrome builds without adding permissions; shortcuts remain customizable through the browser's extension shortcut UI (Firefox `about:addons` → Manage Extension Shortcuts; Chrome `chrome://extensions/shortcuts`) and Ygana adds no custom shortcut settings or storage keys.
- [x] Triggering `toggle-site` on the current window's active http/https tab flips that tab's hostname through the existing serialized site-toggle queue, persists through `browser.storage.local`, and broadcasts to every open tab on that hostname with badge and title updates identical to the popup.
- [x] Triggering `toggle-site` on a tab without an http/https hostname (new tab, `about:` page, extension page, missing URL) is a safe no-op: no storage write, no tab message, and no error.
- [x] Triggering `open-options` opens the Ygana options page through `browser.runtime.openOptionsPage()`.
- [x] Shortcut toggles serialize with popup site toggles, so rapid commands and popup actions leave storage, badges, and pages in agreement; failures are caught and logged with `[ygana]` instead of becoming unhandled rejections.
- [x] Unit tests cover command listeners, toggle on/off, hostname-less no-op, serialization with popup messages, and options opening; built Firefox and Chrome manifests include both commands.

## Out of scope

- Custom in-page or options-page shortcut rebinding UI; browser extension shortcuts stay the source of truth.
- Temporary reveal-all mode or other appearance controls (separate PLAN items).
- Global shortcuts that work while Firefox or Chrome is unfocused.
- Changing popup/toolbar behavior or the site-state schema.

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Manual Firefox: load the built extension, confirm both commands appear in Manage Extension Shortcuts with their defaults, press each on a Japanese page and a second tab on the same hostname, confirm badges/pages toggle together, confirm a non-web tab does nothing, rebind one shortcut, and confirm the new key works.
- Manual Chrome: load `.output/chrome-mv3/` unpacked in Chrome 120+ (or desktop Chromium 120+ per ADR 004), confirm both commands appear, toggle and options work, and record browser version, checked features, load result, and console errors.

Manual Firefox result (2026-12-31): checked Firefox 162.0.2 with `.output/firefox-mv3/` installed temporarily in a fresh profile, using the local fixture server (`scripts/serve.mjs`, `fixtures/test.html`). In `about:addons` → **Manage Extension Shortcuts**, Ygana listed `Toggle Ygana on the current site` (`Alt+Shift+Y`) and `Open Ygana options` (`Alt+Shift+O`). Rebound `toggle-site` through the shortcut UI to `Alt+Shift+U` and confirmed the UI and `browser.commands.getAll()` showed the new shortcut. Pressing `Alt+Shift+U` on the fixture page toggled both same-host tabs off together (rubies removed, badges `OFF`, action titles `Ygana is OFF for 127.0.0.1`, `siteOverrides` stored `false`) and back on together (`60` rubies restored, badges `ON`, titles `Ygana is ON for 127.0.0.1`, stored `true`). Pressing `Alt+Shift+O` opened `options.html`; pressing `Alt+Shift+U` on an `about:blank` tab left storage unchanged. No Ygana/browser JavaScript console errors or stderr errors.

Manual Chrome result (2026-12-31): per [ADR 004](../docs/decisions/004-chromium-equivalence-for-manual-chrome-checks.md), checked desktop Chromium 159.0.8154.112 (no Google Chrome binary present) with `.output/chrome-mv3/` loaded unpacked and, in a second fresh profile, with `.output/ygana-0.1.0-chrome.zip` extracted and loaded via `--load-extension`; both loaded Ygana 0.1.0 with only `storage`/`tabs` permissions and an active service worker. On `chrome://extensions/shortcuts`, both `Toggle Ygana on the current site` (`Alt + Shift + Y`) and `Open Ygana options` (`Alt + Shift + O`) appeared with their defaults. Pressing `Alt+Shift+Y` on the fixture page toggled both same-host tabs off and on together with matching badges, action titles, and `siteOverrides` storage changes; pressing `Alt+Shift+O` opened `options.html`. Console/runtime errors: none from Ygana; only the local fixture server's `/favicon.ico` 404. No Ygana stderr errors.

## Docs impact

- Tutorial: none.
- How-to: none.
- Reference: add a keyboard shortcuts section to `docs/reference/toolbar-and-storage.md` with command names, defaults, behavior, and browser shortcut URLs.
- Explanation: none.
