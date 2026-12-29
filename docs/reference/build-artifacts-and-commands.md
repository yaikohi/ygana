# Build artifacts and commands

This page is the reference for local tasks, CI workflows, release artifacts, and versioning rules.

## Taskfile commands

`Taskfile.yml` is the canonical local and CI command surface. Use `task <name>` from the repository root after `mise install`. The npm scripts remain available as implementation details.

| Task | Purpose |
| --- | --- |
| `task check` | Run typecheck, tests, Firefox build, and `web-ext lint`. |
| `task build` | Build Firefox output into `.output/firefox-mv3/`. |
| `task build:chrome` | Build Chrome output into `.output/chrome-mv3/`. |
| `task package` | Run `wxt zip` and verify the Firefox archives, manifest, and checksums. Alias: `task zip`. |
| `task verify:artifact` | Verify existing Firefox artifacts and regenerate `.output/SHA256SUMS`. |
| `task sign` | Package, sign the Firefox extension with AMO unlisted, copy the signed `.xpi`, and verify checksums. |
| `task release:validate` | Validate `package.json` version, an optional tag, and the matching `CHANGELOG.md` section. |
| `task release:notes` | Extract the current version's changelog section to `.output/release-notes.md`. |
| `task dev` | Run WXT Firefox development mode with reload. |
| `task serve` | Serve the local test page on port 8765. |
| `task test` | Run Vitest. |
| `task typecheck` | Run `wxt prepare` and TypeScript checking. |
| `task lint` | Build and run `web-ext lint` on `.output/firefox-mv3/`. |

`task check` reports one expected `DANGEROUS_EVAL` warning from the bundled kuromoji dependency. `task verify:artifact` requires `unzip`.

## Artifacts

All artifacts are written under `.output/`:

| Artifact | Producer | Meaning |
| --- | --- | --- |
| `.output/firefox-mv3/` | WXT build tasks | Unpacked Firefox MV3 extension with the bundled dictionary. |
| `.output/ygana-firefox-<version>-firefox.zip` | `wxt zip` / `task package` | Unsigned Firefox build archive uploaded by CI. |
| `.output/ygana-firefox-<version>-sources.zip` | `wxt zip` / `task package` | Source archive for AMO source review. |
| `.output/ygana-firefox-<version>-firefox.xpi` | `task sign` / Release workflow | AMO-unlisted-signed extension for permanent installation. |
| `.output/SHA256SUMS` | `task verify:artifact` | SHA-256 checksums for the Firefox zip, sources zip, and signed `.xpi` when present. |
| `.output/release-notes.md` | `task release:notes` | Changelog section for the current version. |

`SHA256SUMS` lines use the standard `sha256sum` format, so verify downloaded release files with `sha256sum -c SHA256SUMS` from the directory containing the artifacts.

## Versioning and release tags

- `package.json` `version` is the source of truth; WXT generates the manifest version from it.
- `CHANGELOG.md` carries a `## <version> - YYYY-MM-DD` section for every release.
- Release tags are annotated `v<version>` tags that match `package.json` exactly.
- `task release:validate` accepts a tag as its first argument, via `TAG`, or from `GITHUB_REF_NAME` when `GITHUB_REF_TYPE` is `tag`.
- `.releaserc.yml` configures the installed `release-skills` skill for `package.json`, `CHANGELOG.md`, release commits, `v` tags, and a `prepare_artifact` hook that runs `task package`.

## CI workflows

### `check.yml`

Runs on pull requests and pushes to `main`:

1. Checkout and install the pinned Node and Task toolchain with `mise`.
2. Install dependencies with `npm ci`.
3. Run `task check`.
4. Run `task package`.
5. Upload the Firefox zip, sources zip, and `SHA256SUMS` as a workflow artifact.

### `release.yml`

Runs on `v*` tag pushes with `contents: write` permissions:

1. Validate the tag and `CHANGELOG.md` with `TAG="${GITHUB_REF_NAME}" task release:validate`.
2. Run `task check`, `task package`, and `task release:notes`.
3. Run `task sign` with `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET` repository secrets.
4. Create or update the GitHub Release for the tag and upload the Firefox zip, signed `.xpi`, sources zip, and `SHA256SUMS`.

Signing is unlisted (`--channel unlisted`); the workflow uploads the source archive for AMO review. No release is published if validation, checks, packaging, or signing fails.
