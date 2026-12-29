# 001 — Toolbar toggle per site

Status: done
Phase: 2

> Historical snapshot: this spec records the change as originally completed; current behavior, paths, and commands are documented in `README.md` and `docs/`. Spec 009 moved `test/test.html` to `fixtures/test.html`.

## Problem / user story

As a Japanese learner, I want to disable furigana for one site from the toolbar, so that busy pages stay readable without changing my settings on every other site.

## Acceptance criteria

- [x] Given a site with no saved override, Ygana annotates it by default as before.
- [x] Clicking the toolbar action on an enabled site disables the exact hostname: existing Ygana `<ruby>` wrappers are removed and original text is restored without reloading, and the action shows the disabled state.
- [x] While a site is disabled, Ygana does not annotate existing or dynamically added text, does not load the tokenizer, and does not keep a page observer running.
- [x] Clicking the toolbar action again enables the site and annotates the current page immediately without reloading; later dynamic content is annotated too, and the action shows the enabled state.
- [x] Site state is stored in `browser.storage.local`, survives reloads and Firefox restarts, and is isolated by exact hostname (`github.com` and `gist.github.com` do not affect each other).
- [x] The toolbar action toggles directly with no popup and displays an `ON`/`OFF` badge and title for the active tab.

## Out of scope

- Global master toggle and options/popup UI
- Subdomain inheritance or path-scoped rules
- ~~Live synchronization in other already-open tabs (they pick up the state on reload)~~ Superseded by [spec 002](002-audit-fixes.md): toggling now updates every open tab for the exact hostname immediately.
- Custom toolbar icons
- Chromium support

## Verification

- Automated: `npm run check`; unit tests for exact-hostname state, persisted default/override behavior, and removing generated annotation while preserving original text.
- Manual Firefox: serve `test/test.html` on `localhost:8765` and `127.0.0.1:8765`; toggle `localhost` off and confirm annotations disappear immediately, dynamic button no longer annotates, `127.0.0.1` remains annotated, badge/title update, and state survives reload and Firefox restart; toggle back on and confirm the page annotates without reload.

## Docs impact

- Tutorial: none
- How-to: `docs/how-to/disable-a-site.md`
- Reference: `docs/reference/toolbar-and-storage.md`
- Explanation: none
