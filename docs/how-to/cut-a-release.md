# Cut a release

Releases use Semantic Versioning with `package.json` as the version source and `vX.Y.Z` Git tags. Prepare the version on a branch, merge it through a pull request after the required `check` job passes, then create and push the annotated `vX.Y.Z` tag from the merged `main`. Pushing a version-matching tag starts the GitHub Release workflow, which validates the release, runs checks, packages artifacts, signs the extension through AMO unlisted, and publishes the GitHub Release. Signing and GitHub Release publication remain Firefox-only; Chrome builds and the Chrome zip are local and CI artifacts, not signed release files.

## Prerequisites

- Push access to `yaikohi/ygana-firefox` and permission to push tags and releases.
- GitHub repository secrets `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET` containing AMO API credentials for the account that owns the add-on with Gecko ID `ygana@ygana.local`.
- A clean, up-to-date `main` branch synced with `origin/main`, with `task check` passing.
- Node, Task, and `unzip` available locally via `mise install` and the platform packages.

## Prepare a version on a branch

Create a release branch from `main`:

```sh
git switch main
git pull --ff-only
git switch -c release/vX.Y.Z
```

Use the installed `release-skills` skill or do the equivalent manually. Both flows prepare the version and changelog on this branch and leave the tag for merged `main`.

With the skill, run `/skill:release-skills` or ask pi to cut a release. It reads `.releaserc.yml`, updates `package.json`, generates the `CHANGELOG.md` entry from Conventional Commits, and creates the `chore: release vX.Y.Z` commit on the release branch. Review the proposed version, changelog, and commit before confirming any push. If the skill also creates an annotated `vX.Y.Z` tag locally, keep it local; delete it before recreating the tag on merged `main` after the pull request merges.

Manual equivalent:

```sh
npm version X.Y.Z --no-git-tag-version
```

Add a `## X.Y.Z - YYYY-MM-DD` section to `CHANGELOG.md`, then:

```sh
git add package.json package-lock.json CHANGELOG.md
git commit -m "chore: release vX.Y.Z"
```

Push the release branch and open a pull request against `main`. Wait for the required `check` job to pass, then merge the pull request. Do not push the release commit or tag directly to `main`.

## Validate locally

From the release branch before opening or merging the pull request:

```sh
TAG=vX.Y.Z task release:validate
task check
task e2e
task package
task verify:artifact
task release:notes
```

`release:validate` checks that `package.json`, the optional tag, and `CHANGELOG.md` agree. `task check` runs typecheck, Oxlint, Oxfmt format checking, tests, the Firefox build, `web-ext lint`, Chrome package build/verification, and fallow dead-code checks. `task e2e` runs the headless Firefox smoke test. `task package` builds and checks the unsigned Firefox archive's manifest version, required files, and checksums. `task verify:artifact` re-verifies the packaged Firefox artifacts and regenerates checksums. `task release:notes` writes `.output/release-notes.md`. Chrome packaging is verified by `task check` (or explicitly with `task package:chrome`) and is not part of the signed GitHub Release.

To test AMO signing locally, export `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET` in your shell and run:

```sh
task sign
```

Do not commit credentials or print secret values. AMO signing requires network access and is not part of the regular check workflow.

## Tag and publish

After the pull request is merged into `main`, update your local `main` and create the annotated tag on the merged commit:

```sh
git switch main
git pull --ff-only
git tag -d vX.Y.Z 2>/dev/null || true
git tag -a vX.Y.Z -m "Ygana vX.Y.Z"
git push origin vX.Y.Z
```

The tag push triggers `.github/workflows/release.yml`. It:

1. Validates that the tag, `package.json` version, and `CHANGELOG.md` section match.
2. Runs `task check`, `task e2e`, `task package`, and `task release:notes`.
3. Signs `.output/firefox-mv3/` with `web-ext sign --channel unlisted` using the repository secrets.
4. Creates or updates the GitHub Release for the tag and uploads the unsigned Firefox zip, signed `.xpi`, source archive, and `SHA256SUMS`. The generated Chrome zip is not uploaded to the GitHub Release.

If the release already exists because the release skill created it, the workflow updates its notes and uploads the artifacts with `--clobber`.

## Related

- [Store submission quality checklist](store-submission-checklist.md)
- [Install, update, or uninstall from a release](install-from-release.md)
- [Build artifacts and commands](../reference/build-artifacts-and-commands.md)
