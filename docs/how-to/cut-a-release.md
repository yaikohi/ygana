# Cut a release

Releases use Semantic Versioning with `package.json` as the version source and `vX.Y.Z` Git tags. Pushing a version-matching tag starts the GitHub Release workflow, which validates the release, runs checks, packages artifacts, signs the extension through AMO unlisted, and publishes the GitHub Release.

## Prerequisites

- Push access to `yaikohi/ygana-firefox` and permission to push tags and releases.
- GitHub repository secrets `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET` containing AMO API credentials for the account that owns the add-on with Gecko ID `ygana@ygana.local`.
- A clean `main` branch synced with `origin/main`, with `task check` passing.
- Node, Task, and `unzip` available locally via `mise install` and the platform packages.

## Prepare a version

Use the installed `release-skills` skill or do the equivalent manually.

With the skill, run `/skill:release-skills` or ask pi to cut a release. It reads `.releaserc.yml`, updates `package.json`, generates the `CHANGELOG.md` entry from Conventional Commits, commits `chore: release vX.Y.Z`, and creates an annotated `vX.Y.Z` tag. Review the proposed version, changelog, commit, and tag before confirming the push.

Manual equivalent:

```sh
npm version X.Y.Z --no-git-tag-version
```

Add a `## X.Y.Z - YYYY-MM-DD` section to `CHANGELOG.md`, then:

```sh
git add package.json package-lock.json CHANGELOG.md
git commit -m "chore: release vX.Y.Z"
git tag -a vX.Y.Z -m "Ygana vX.Y.Z"
```

## Validate locally

```sh
TAG=vX.Y.Z task release:validate
task check
task package
task verify:artifact
task release:notes
```

`release:validate` checks that `package.json`, the optional tag, and `CHANGELOG.md` agree. `task package` builds and checks the unsigned archive's manifest version, required files, and checksums. `task release:notes` writes `.output/release-notes.md`.

To test AMO signing locally, export `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET` in your shell and run:

```sh
task sign
```

Do not commit credentials or print secret values. AMO signing requires network access and is not part of the regular check workflow.

## Publish

Push the release commit and tag:

```sh
git push origin main
git push origin vX.Y.Z
```

The tag push triggers `.github/workflows/release.yml`. It:

1. Validates that the tag, `package.json` version, and `CHANGELOG.md` section match.
2. Runs `task check`, `task package`, and `task release:notes`.
3. Signs `.output/firefox-mv3/` with `web-ext sign --channel unlisted` using the repository secrets.
4. Creates or updates the GitHub Release for the tag and uploads the unsigned Firefox zip, signed `.xpi`, source archive, and `SHA256SUMS`.

If the release already exists because the release skill created it, the workflow updates its notes and uploads the artifacts with `--clobber`.

## Related

- [Install, update, or uninstall from a release](install-from-release.md)
- [Build artifacts and commands](../reference/build-artifacts-and-commands.md)
