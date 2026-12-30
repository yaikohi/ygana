# Install Ygana in Chrome

Ygana supports desktop Chrome 120 and later. Chrome builds are not part of the signed GitHub Release yet; build the extension locally and load it unpacked.

## Build and load unpacked

1. Install the pinned toolchain and dependencies from the repository root:
   ```sh
   mise install
   npm install
   ```
2. Build the Chrome extension:
   ```sh
   task build:chrome
   ```
   The unpacked extension is written to `.output/chrome-mv3/` with a Chrome MV3 manifest.
3. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `.output/chrome-mv3/`.
4. Pin or show the Ygana toolbar button if it is not visible in the toolbar.

For a reload-on-change development session, run `task dev:chrome`. Reload the extension from `chrome://extensions` after changes.

## Use the Chrome zip

Run:

```sh
task package:chrome
```

This builds `.output/chrome-mv3/`, creates `.output/ygana-<version>-chrome.zip`, and verifies the Chrome manifest, required runtime files, dictionary payloads, and notices without needing a Chrome binary. To load the packaged build, unpack `ygana-<version>-chrome.zip` into a directory and select that directory with **Load unpacked** in `chrome://extensions`. The zip is for local or CI distribution; uploading to the Chrome Web Store is not supported yet.

## Check the installation

Run `task serve` and open <http://localhost:8765/test.html> to check annotations, tooltips, the per-site toggle across same-host tabs, and vocabulary features. No Gecko-only manifest fields are included in the Chrome build.

## Related

- [Build artifacts and commands](../reference/build-artifacts-and-commands.md)
- [Toolbar action, options, and storage](../reference/toolbar-and-storage.md)
- [Architecture and privacy](../explanation/architecture-and-privacy.md)
