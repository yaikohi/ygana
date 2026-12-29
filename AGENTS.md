# Ygana Firefox

Firefox MV3 WebExtension that adds `<ruby>` furigana above Japanese kanji on web pages. Built with WXT + TypeScript. First target is Firefox; Chrome may follow via `npm run build:chrome`.

## Layout

- `wxt.config.ts` — WXT config, manifest metadata generated from here (do not add a static `manifest.json`)
- `modules/kuromoji-dict.ts` — copies kuromoji's `dict/*.dat.gz` from `node_modules` into the build output and registers public paths for `browser.runtime.getURL`
- `modules/kanjidic-data.ts` — copies the committed KANJIDIC2 and JMdict payloads and notices into the build output under `data/`
- `data/KANJIDIC2-NOTICE.md` — EDRDG/KANJIDIC2 attribution and CC BY-SA 4.0 notice for the derived payload
- `data/JMDICT-NOTICE.md` — EDRDG/JMdict attribution and CC BY-SA 4.0 notice for the derived payload
- `src/entrypoints/content.ts` — content script entry; wires lazy tokenizer, annotator, page observer, appearance color, hover-only class, and lazy dictionary tooltip
- `src/entrypoints/options/` — options page for theme choice, light/dark furigana colors, reading script, hover-only readings, and dictionary individual-kanji entries
- `src/core/` — pure, unit-tested logic: `kanji.ts` (regex helpers, hiragana↔katakana), `annotate.ts` (token → segment planning per text run, including base-form word hints), `tokenizer.ts` (kuromoji wrapper), `site-state.ts`, `appearance.ts` (appearance defaults/validation/color resolution/reading script/hover-only/individual-kanji), `dictionary.ts` (KANJIDIC2 and JMdict payload parsing, word lookup, unique-kanji lookup), `tooltip-position.ts` (viewport clamping)
- `src/dom/` — DOM/browser logic: `excluded.ts` (skipped tags/regions), `annotator.ts` (grouped text runs + ruby insertion and live reading-script updates, tokenizer injected), `observer.ts` (debounced MutationObserver on `document.documentElement`), `site-store.ts`, `appearance-store.ts`, `appearance-form.ts`, `furigana-color.ts`, `hover-only.ts` (hover-only class), `dictionary-loader.ts` (lazy bundled gzip fetch/decompress), `dictionary-tooltip.ts` (delegated hover/focus lifecycle, rendering, positioning)
- `src/shims/path.ts` — minimal `path.join` shim aliased in Vite for kuromoji's browser loader
- `tests/` — Vitest tests mirroring `src/` (unit + happy-dom DOM tests)
- `README.md` — install, use, privacy/data handling, and development overview
- `LICENSE` — MIT license declared in `package.json`
- `test/test.html` — fixture page used by manual checks and `task e2e`; static, dynamic, excluded-node, dynamic excluded/title, and existing-ruby cases
- `scripts/serve.mjs` — static test server, also exported for `task e2e`
- `scripts/e2e.mjs` — headless Firefox smoke test that builds the extension, serves the fixture, installs the temporary add-on, checks annotations/tooltips/options/errors, and cleans up
- `scripts/install-firefox.mjs` — launches your default Firefox profile with Ygana installed temporarily via Marionette; close Firefox first or use `task dev` for an isolated browser
- `scripts/marionette.mjs` — shared Firefox Marionette client used by the e2e test and install script
- `scripts/build-kanjidic2-data.mjs` — regenerates `data/kanjidic2.json.gz` from a local KANJIDIC2 XML/XML gzip file; not run during normal builds
- `scripts/build-jmdict-data.mjs` — regenerates `data/jmdict.json.gz` from a local JMdict XML/XML gzip file; not run during normal builds
- `scripts/verify-artifact.mjs` — verifies Firefox archives, manifest version, required entries including both dictionary payloads/notices and 2 MiB budgets, and writes `.output/SHA256SUMS`
- `scripts/validate-release.mjs` — validates semantic version, matching `vX.Y.Z` tag, and `CHANGELOG.md` section
- `scripts/release-notes.mjs` — extracts the current version's changelog section to `.output/release-notes.md`
- `scripts/sign-amo.mjs` — signs the packaged extension with AMO unlisted using `WEB_EXT_API_KEY`/`WEB_EXT_API_SECRET`
- `CHANGELOG.md` — versioned release history; required for release validation
- `.releaserc.yml` — `release-skills` configuration for versioning, changelog, tags, and package verification hook
- `mise.toml` — pinned Node and Task versions
- `Taskfile.yml` — canonical local and CI task surface over npm scripts and release scripts
- `.github/workflows/check.yml` — GitHub Actions check and unsigned artifact upload on PRs and `main`
- `.github/workflows/release.yml` — tag-triggered validation, packaging, AMO unlisted signing, and GitHub Release publication
- `specs/` — one-page feature specs; template at `specs/000-template.md`
- `docs/` — user and contributor documentation; index at `docs/README.md`
- `~/projects/pi-workflows/` — shared prompt templates (`/feature`, `/implement-feature`, `/team-feature`), subagent roles, and the developer → auditor → merge-gate → integrator workflow; linked into `~/.pi/agent/` by duskfig
- `AGENTS.md` — this file

## Commands

- `mise install` — install pinned Node and Task
- `task check` — typecheck, tests, build, and lint; fast check without Firefox, used in CI and before commits
- `task e2e` — build the extension and run the headless Firefox smoke test; requires Firefox (or `FIREFOX=/path/to/firefox`)
- `task dev` — WXT dev mode for Firefox with reload-on-change
- `task install` — build and install Ygana temporarily into your default Firefox profile; close Firefox first (or set `FIREFOX_PROFILE`)
- `task build` — production build to `.output/firefox-mv3/`
- `task build:chrome` — Chrome build to `.output/chrome-mv3/`
- `task package` — build, package, verify Firefox archives/manifest, and write `SHA256SUMS` (alias `task zip`)
- `task verify:artifact` — re-verify packaged artifacts and regenerate checksums; requires `unzip`
- `task sign` — package and sign with AMO unlisted; requires `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET`
- `task release:validate` — validate package version, optional `TAG`, and `CHANGELOG.md` entry
- `task release:notes` — write the current changelog section to `.output/release-notes.md`
- `task typecheck` / `task test` / `task lint` / `task serve` — individual development tasks
- npm scripts remain available as implementation details; use Taskfile tasks in docs and CI

## Feature workflow

Read this file, then the relevant spec in `specs/` and phase in `PLAN.md`.

1. Clarify an idea into `specs/NNN-slug.md` with `/feature <idea>`; do not write code before the spec is approved.
2. Implement from the spec with `/implement-feature specs/NNN-slug.md`; write failing tests first where practical.
3. Verify using the Definition of Done below.
4. Review against both the spec's acceptance criteria and these invariants (`/parallel-review` or `/review-loop`). For a full role-separated pass, run `/team-feature` with no argument to pick the first unchecked `Product` item in `PLAN.md`, or pass an idea/spec path: it creates a spec from the idea when needed, then loops developer → auditor → merge-gate (up to three rounds) on `feat/NNN-slug`. A developer implements and commits, a read-only auditor checks the branch and runs `npm run check`, and a read-only merge gate returns `VERDICT: MERGE` or `VERDICT: BLOCK`. On a block, the next round continues on the same branch. On `VERDICT: MERGE`, an integration role pushes the branch, opens or reuses a pull request, waits for the required CI `check`, and merges to `main` only if CI passes. The roles open as visible Herdr tabs when launched inside Herdr.
5. Update the spec status, link it from `PLAN.md`, and commit one logical change. Ask before committing directly on `main`; the feature loop merges through a pull request only after the merge gate and required CI check pass.

## Definition of Done

- `task check` passes; the single expected `web-ext lint` `DANGEROUS_EVAL` warning is allowed.
- `task e2e` passes for browser-dependent changes (DOM/rendering, options, manifest, storage, dictionary); visual styling and layout still need a manual Firefox check.
- Behaviour has tests where practical; DOM/rendering changes are checked in real Firefox.
- Invariants below are respected; no unnecessary dependencies; smallest coherent change.
- Relevant docs are updated in the correct Diataxis location, or the spec states docs impact is `none`.
- Feature spec status and `PLAN.md` are updated.
- Reviewed against the acceptance criteria and these standards before commit.

## Docs map

- `docs/tutorials/` — guided first use.
- `docs/how-to/` — task recipes.
- `docs/reference/` — settings, storage keys, exclusions, commands.
- `docs/explanation/` — architecture, design rationale, privacy model.
- `docs/decisions/` — short ADRs for durable choices.

Create a page only when there is content, and keep each page in one quadrant.

## Verification

Run `task check` (or `npm run check`). `web-ext lint` reports one expected `DANGEROUS_EVAL` warning from the bundled kuromoji dependency; do not "fix" it by editing dependency code. `task check` stays Firefox-free.

When DOM/rendering, options, manifest, storage, or dictionary behavior changes, also run `task e2e`. It requires a headless-capable Firefox executable on `PATH`, or set `FIREFOX=/path/to/firefox`. It builds `.output/firefox-mv3/`, starts the local fixture server, installs the built extension as a temporary add-on in headless Firefox, runs the smoke checks (static/dynamic/SPA annotations with the real bundled kuromoji dictionary, hover/focus word and kanji dictionary tooltip loading the bundled payloads, exclusions and title, uncaught page/extension errors, options persistence and live updates including hover-only mode and individual-kanji visibility), and cleans up Firefox, the server, and the temporary profile.

`task e2e` does not assert visual styling or layout. When changing appearance, CSS, toolbar/site-state behavior, hover-only visuals, or tooltip placement/readability, still check `test/test.html` manually in Firefox (`npm run serve` + `npm run dev`), including toggling one of two tabs on the same hostname updating both pages and badges immediately, and real-site SPA navigation (e.g. GitHub repo navigation).

## Rules and invariants

- Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noUnused*`). Auto-imports are disabled (`imports: false`); use explicit imports.
- Keep pure decision logic in `src/core/` and DOM work in `src/dom/`; inject the tokenizer into `createAnnotator` so tests never need kuromoji or `browser`.
- Tokenizer: `kuromoji` npm package; dictionary is NOT committed — it is copied at build time from `node_modules/kuromoji/dict` by the WXT module. Manifest version `0.1.0` comes from `package.json`; MV3 is pinned in `wxt.config.ts`.
- Hover dictionary: KANJIDIC2- and JMdict-derived gzipped JSON payloads and CC BY-SA 4.0 notices are committed under `data/`; `modules/kanjidic-data.ts` copies them at build time and the content script loads them lazily from `browser.runtime.getURL` on first tooltip, caching each and retrying the failed one after a safe failure. The tooltip shows the matching word entry first (using `data-ygana-word` base form when available), then optional per-kanji entries controlled by `appearance.showIndividualKanji` (default on); when off, KANJIDIC2 is not loaded. Keep each compressed payload at or below 2 MiB; regenerate only from local KANJIDIC2/JMdict XML files, never in a build hook or from the network. Attribution must name KANJIDIC2 or JMdict, EDRDG, the source URL, CC BY-SA 4.0, and modifications; record source/license decisions in `docs/decisions/` and `docs/reference/dictionary-data.md`.
- Annotate only kanji-bearing tokens; `<rt>` shows the configured reading script (hiragana by default, or katakana). Never rewrite `innerHTML`; only replace individual text nodes. Group inline text nodes within a block before tokenizing so words split by inline tags keep correct readings, and track each text node's last value in a `WeakMap` so in-place updates are re-annotated.
- Never modify `head`, `title`, `script`, `style`, `code`, `pre`, form fields, `ruby/rt`, `contenteditable`/`translate="no"` subtrees, or the tooltip container (ancestor-aware exclusion), including in-place character-data mutations inside those ancestors. Ygana-owned `ruby.ygana-ruby` elements are focusable with `tabindex="0"` in either hover-only mode; site-provided `<ruby>` elements must stay untouched and never trigger the tooltip. The tooltip itself uses `data-ygana-tooltip`, ignores pointer events, stays in the viewport without layout shift, hides on leave/blur/Escape, and is removed when annotations/site are disabled.
- Keep the `MutationObserver` connected (no disconnect during async tokenizer loads) and skip our own inserted nodes; debounce dynamic changes.
- Firefox MV3; no remote scripts or remote fetches. Build must stay offline after `npm install` (Nix flake requirement): no network calls in build hooks or runtime config.
- Do not add dependencies unless needed; package installs are recorded in `package.json`.
- `package.json` `version` is the source of truth; WXT generates the manifest version. Never edit a generated manifest. Releases require a matching `v<version>` tag and `## <version>` section in `CHANGELOG.md`.
- Release artifacts live under `.output/`: unsigned Firefox zip, sources zip, optional AMO-signed `.xpi`, and `SHA256SUMS`. Do not commit artifacts or AMO secrets.
- `Taskfile.yml` is the canonical command surface; keep docs and CI aligned with it. Release signing runs through `task sign` and the tag-triggered GitHub Actions workflow.

## Known future work

- Global master toggle (per-site toolbar toggle is done).
- Move tokenizer into a background page/messaging to avoid loading the 18 MB dictionary per tab.
- Nix flake + home-manager module packaging (see `PLAN.md`).
