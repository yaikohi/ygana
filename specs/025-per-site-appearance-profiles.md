# 025 — Per-site appearance profiles

Status: done
Phase: 2 — Controls, options, and hover

## Problem / user story

As a Ygana user, I want a site to override the global furigana colors, reading script, and hover-only visibility while everything else stays global, so that special sites can look and read differently without affecting the rest of the web.

## Acceptance criteria

- [x] Per-site profiles are stored locally under `siteAppearances` as an object mapping exact hostnames to objects containing `lightColor`, `darkColor`, `readingScript`, and `hoverOnly`; malformed values are ignored, empty entries are omitted, and no new permission or network call is added.
- [x] The content script resolves each configured field over the global `appearance` settings (including any site override from `siteOverrides` for the site toggle), applies the resolved colors, reading script, and hover-only class live, and keeps theme, reading style, and individual-kanji visibility global.
- [x] Existing and newly added annotations, visible tooltips, and open tabs update immediately when either global appearance or a site profile changes, without reloading; disabling a site profile reverts that hostname to global values, and hostnames match exactly with no subdomain or port inheritance.
- [x] On a supported `http`/`https` page, the popup's **Options** link and **More appearance settings** button open the options page with a validated `?site=<hostname>` query. The options page reveals a **This site** section for that hostname only; a direct options page open or invalid query leaves the section hidden.
- [x] The **This site** section shows the hostname and lets the user enable **Use a custom appearance on this site**, choose light/dark furigana colors (with hex readouts), choose hiragana or katakana, and set hover-only visibility. With the profile off, controls are disabled and display the resolved global values; enabling saves a full four-field snapshot; disabling removes the site entry.
- [x] Site profile saves are serialized, roll back and announce an error on failure, show saving/saved status, and offer **Try again** on load failure. Global form loading, editing, reset-to-defaults, and save behavior are unchanged; **Reset to defaults** resets global settings only and does not delete site profiles.
- [x] Unit tests cover parsing/resolution/storage, options site form load/edit/disable/failure/retry, popup hostname handoff, and content-script live resolution and update behavior.

## Out of scope

- Per-site theme, reading style, individual-kanji visibility, dictionary data, exclusions, or vocabulary settings.
- Per-site on/off state (already stored under `siteOverrides`).
- Subdomain, path, or port-specific profiles; profile import/export or sync.
- A popup control for editing site appearance profiles or automatically clearing profiles on global reset.

## Verification

- Automated: `task check`
- Automated: `task e2e`
- Manual Firefox: load the fixture page, open options from the popup on both tabs on the same hostname, confirm the **This site** section shows that hostname; enable a profile with distinct colors, katakana, and hover-only off; confirm both tabs update live without reload; change global settings and confirm profile fields stay overridden while global-only fields change; disable the profile and confirm both tabs return to global values; open options directly and confirm no **This site** section appears; reload and confirm the profile persists.
- Manual Chrome: load `.output/chrome-mv3/` unpacked in Chrome 120+ (or desktop Chromium 120+ per ADR 004), confirm popup-to-options hostname handoff, site profile saving/loading/live updates, and record browser version, commands, checked features, load result, and console errors.

Automated verification result (2026-12-31): `task check` passed (typecheck, Oxlint, Oxfmt, 36 test files / 244 tests, Firefox build, `web-ext lint`, Chrome package verification, fallow), and `task e2e` passed with real-Firefox checks for popup-to-options hostname handoff, visible **This site** section, and saving a four-field site profile. Manual visual Firefox and Chrome checks remain pending.

## Docs impact

- Tutorial: none.
- How-to: document opening options for a site and editing per-site appearance; update `docs/how-to/hide-readings-until-hover.md` for the site profile visibility control.
- Reference: document the **This site** section, popup-to-options query, `siteAppearances` schema/resolution, and permissions updates in `docs/reference/toolbar-and-storage.md`.
- Explanation: describe per-site resolution, storage, live updates, and reset behavior in `docs/explanation/architecture-and-privacy.md`.
