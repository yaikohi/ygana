# Ygana Firefox

Firefox MV3 WebExtension that adds `<ruby>` furigana above Japanese kanji on web pages. Built with WXT + TypeScript. First target is Firefox; Chrome may follow via `npm run build:chrome`.

## Layout

- `wxt.config.ts` — WXT config, manifest metadata generated from here (do not add a static `manifest.json`)
- `modules/kuromoji-dict.ts` — copies kuromoji's `dict/*.dat.gz` from `node_modules` into the build output and registers public paths for `browser.runtime.getURL`
- `src/entrypoints/content.ts` — content script entry; wires lazy tokenizer, annotator, page observer, appearance color
- `src/entrypoints/options/` — options page for theme choice, light/dark furigana colors, reading script, and hover-only readings
- `src/core/` — pure, unit-tested logic: `kanji.ts` (regex helpers, hiragana↔katakana), `annotate.ts` (token → segment planning per text run), `tokenizer.ts` (kuromoji wrapper), `site-state.ts`, `appearance.ts` (appearance defaults/validation/color resolution/reading script/hover-only)
- `src/dom/` — DOM/browser logic: `excluded.ts` (skipped tags/regions), `annotator.ts` (grouped text runs + ruby insertion and live reading-script updates, tokenizer injected), `observer.ts` (debounced MutationObserver on `document.documentElement`), `site-store.ts`, `appearance-store.ts`, `appearance-form.ts`, `furigana-color.ts`, `hover-only.ts` (hover-only class and Ygana-only focusability)
- `src/shims/path.ts` — minimal `path.join` shim aliased in Vite for kuromoji's browser loader
- `tests/` — Vitest tests mirroring `src/` (unit + happy-dom DOM tests)
- `README.md` — install, use, privacy/data handling, and development overview
- `LICENSE` — MIT license declared in `package.json`
- `test/test.html` — manual test page with static, dynamic, excluded-node, dynamic excluded/title, and existing-ruby cases
- `scripts/serve.mjs` — static test server
- `mise.toml` — pinned Node and Task versions
- `Taskfile.yml` — thin wrappers over npm scripts; CI runs `task check`
- `.github/workflows/check.yml` — GitHub Actions check on PRs and `main`
- `specs/` — one-page feature specs; template at `specs/000-template.md`
- `docs/` — user and contributor documentation; index at `docs/README.md`
- `.pi/prompts/` — project prompt templates: `/feature`, `/implement-feature`, `/team-feature`
- `.pi/agents/` — project subagent roles: `feature-developer`, `feature-auditor`, `merge-gate`, `feature-integrator`
- `.pi/workflows/feature-team.js` — developer → auditor → merge-gate → integrator workflow used by `/team-feature`
- `AGENTS.md` — this file

## Commands

- `mise install` — install pinned Node and Task
- `task check` — same gate as `npm run check`; used in CI
- `npm run dev` — WXT dev mode for Firefox with reload-on-change
- `npm run build` — production build to `.output/firefox-mv3/`
- `npm run build:chrome` — Chrome build to `.output/chrome-mv3/`
- `npm run typecheck` — `wxt prepare && tsc --noEmit`
- `npm run test` — Vitest run
- `npm run lint` — build + `web-ext lint` on `.output/firefox-mv3`
- `npm run check` — typecheck + tests + lint (use before every commit)
- `npm run serve` — serve `test/test.html` at http://localhost:8765/test.html

## Feature workflow

Read this file, then the relevant spec in `specs/` and phase in `PLAN.md`.

1. Clarify an idea into `specs/NNN-slug.md` with `/feature <idea>`; do not write code before the spec is approved.
2. Implement from the spec with `/implement-feature specs/NNN-slug.md`; write failing tests first where practical.
3. Verify using the Definition of Done below.
4. Review against both the spec's acceptance criteria and these invariants (`/parallel-review` or `/review-loop`). For a full role-separated pass, run `/team-feature` with no argument to pick the first unchecked `Product` item in `PLAN.md`, or pass an idea/spec path: it creates a spec from the idea when needed, then loops developer → auditor → merge-gate (up to three rounds) on `feat/NNN-slug`. A developer implements and commits, a read-only auditor checks the branch and runs `npm run check`, and a read-only merge gate returns `VERDICT: MERGE` or `VERDICT: BLOCK`. On a block, the next round continues on the same branch. On `VERDICT: MERGE`, an integration role pushes the branch, opens or reuses a pull request, waits for the required CI `check`, and merges to `main` only if CI passes. The roles open as visible Herdr tabs when launched inside Herdr.
5. Update the spec status, link it from `PLAN.md`, and commit one logical change. Ask before committing directly on `main`; the feature loop merges through a pull request only after the merge gate and required CI check pass.

## Definition of Done

- `npm run check` passes; the single expected `web-ext lint` `DANGEROUS_EVAL` warning is allowed.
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

Run `npm run check`. `web-ext lint` reports one expected `DANGEROUS_EVAL` warning from the bundled kuromoji dependency; do not "fix" it by editing dependency code. When DOM/rendering changes, also load the extension in Firefox (`npm run serve` + `npm run dev`) and check `test/test.html`:
static paragraph gets ruby, existing `<ruby>` untouched, `pre/code`, `input`, `textarea`, `contenteditable`, and `translate="no"` untouched, clicking the button annotates the dynamic paragraph, dynamic excluded-content and Japanese title updates stay plain text, in-app SPA navigation (e.g. GitHub repo navigation) still annotates, and toggling one of two tabs on the same hostname updates both pages and badges immediately.

## Rules and invariants

- Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noUnused*`). Auto-imports are disabled (`imports: false`); use explicit imports.
- Keep pure decision logic in `src/core/` and DOM work in `src/dom/`; inject the tokenizer into `createAnnotator` so tests never need kuromoji or `browser`.
- Tokenizer: `kuromoji` npm package; dictionary is NOT committed — it is copied at build time from `node_modules/kuromoji/dict` by the WXT module. Manifest version `0.1.0` comes from `package.json`; MV3 is pinned in `wxt.config.ts`.
- Annotate only kanji-bearing tokens; `<rt>` shows the configured reading script (hiragana by default, or katakana). Never rewrite `innerHTML`; only replace individual text nodes. Group inline text nodes within a block before tokenizing so words split by inline tags keep correct readings, and track each text node's last value in a `WeakMap` so in-place updates are re-annotated.
- Never modify `head`, `title`, `script`, `style`, `code`, `pre`, form fields, `ruby/rt`, or `contenteditable`/`translate="no"` subtrees (ancestor-aware exclusion), including in-place character-data mutations inside those ancestors. Hover-only mode may add/remove `tabindex` only on Ygana-owned `ruby.ygana-ruby` elements and must leave site-provided `<ruby>` untouched.
- Keep the `MutationObserver` connected (no disconnect during async tokenizer loads) and skip our own inserted nodes; debounce dynamic changes.
- Firefox MV3; no remote scripts or remote fetches. Build must stay offline after `npm install` (Nix flake requirement): no network calls in build hooks or runtime config.
- Do not add dependencies unless needed; package installs are recorded in `package.json`.

## Known future work

- Global master toggle (per-site toolbar toggle is done).
- Move tokenizer into a background page/messaging to avoid loading the 18 MB dictionary per tab.
- Nix flake + home-manager module packaging (see `PLAN.md`).
