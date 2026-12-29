# Ygana Firefox

Firefox MV3 WebExtension that adds `<ruby>` furigana above Japanese kanji on web pages. Built with WXT + TypeScript. First target is Firefox; Chrome may follow via `npm run build:chrome`.

## Layout

- `wxt.config.ts` — WXT config, manifest metadata generated from here (do not add a static `manifest.json`)
- `modules/kuromoji-dict.ts` — copies kuromoji's `dict/*.dat.gz` from `node_modules` into the build output and registers public paths for `browser.runtime.getURL`
- `src/entrypoints/content.ts` — content script entry; wires lazy tokenizer, annotator, page observer
- `src/core/` — pure, unit-tested logic: `kanji.ts` (regex helpers, katakana→hiragana), `annotate.ts` (token → segment planning per text run), `tokenizer.ts` (kuromoji wrapper)
- `src/dom/` — DOM/browser logic: `excluded.ts` (skipped tags/regions), `annotator.ts` (grouped text runs + ruby insertion, tokenizer injected), `observer.ts` (debounced MutationObserver on `document.documentElement`)
- `src/shims/path.ts` — minimal `path.join` shim aliased in Vite for kuromoji's browser loader
- `tests/` — Vitest tests mirroring `src/` (unit + happy-dom DOM tests)
- `test/test.html` — manual test page with static, dynamic, excluded-node, and existing-ruby cases
- `scripts/serve.mjs` — static test server
- `specs/` — one-page feature specs; template at `specs/000-template.md`
- `docs/` — user and contributor documentation; index at `docs/README.md`
- `.pi/prompts/` — project prompt templates: `/feature`, `/implement-feature`
- `AGENTS.md` — this file

## Commands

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
4. Review against both the spec's acceptance criteria and these invariants (`/parallel-review` or `/review-loop`).
5. Update the spec status, link it from `PLAN.md`, and commit one logical change. Ask before committing on `main`.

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
static paragraph gets ruby, existing `<ruby>` untouched, `pre/code`, `input`, `contenteditable`, and `translate="no"` untouched, clicking the button annotates the dynamic paragraph, and in-app SPA navigation (e.g. GitHub repo navigation) still annotates.

## Rules and invariants

- Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noUnused*`). Auto-imports are disabled (`imports: false`); use explicit imports.
- Keep pure decision logic in `src/core/` and DOM work in `src/dom/`; inject the tokenizer into `createAnnotator` so tests never need kuromoji or `browser`.
- Tokenizer: `kuromoji` npm package; dictionary is NOT committed — it is copied at build time from `node_modules/kuromoji/dict` by the WXT module. Manifest version `0.1.0` comes from `package.json`; MV3 is pinned in `wxt.config.ts`.
- Annotate only kanji-bearing tokens; `<rt>` shows hiragana. Never rewrite `innerHTML`; only replace individual text nodes. Group inline text nodes within a block before tokenizing so words split by inline tags keep correct readings, and track each text node's last value in a `WeakMap` so in-place updates are re-annotated.
- Never modify `script`, `style`, `code`, `pre`, form fields, `ruby/rt`, or `contenteditable`/`translate="no"` subtrees (ancestor-aware exclusion).
- Keep the `MutationObserver` connected (no disconnect during async tokenizer loads) and skip our own inserted nodes; debounce dynamic changes.
- Firefox MV3; no remote scripts or remote fetches. Build must stay offline after `npm install` (Nix flake requirement): no network calls in build hooks or runtime config.
- Do not add dependencies unless needed; package installs are recorded in `package.json`.

## Known future work

- Per-site or global toggle (toolbar action + storage).
- Move tokenizer into a background page/messaging to avoid loading the 18 MB dictionary per tab.
- Options for katakana vs hiragana reading display.
- Nix flake + home-manager module packaging (see `PLAN.md`).
