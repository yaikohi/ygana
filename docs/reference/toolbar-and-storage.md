# Toolbar action and storage

## Toolbar action

- Ygana adds one toolbar button with no popup.
- Clicking it toggles furigana for the active tab's exact hostname.
- The badge shows `ON` for enabled sites and `OFF` for disabled sites.
- The button title includes the hostname and current state, for example `Ygana is OFF for github.com (click to enable)`.
- Toggling updates the current tab immediately without reloading. Other already-open tabs on the same hostname pick up the change on reload.

## Storage

Per-site overrides are stored in `browser.storage.local` under the key `siteOverrides`.

- Value: an object mapping exact hostnames to booleans, for example `{ "github.com": false, "gist.github.com": true }`.
- A missing hostname entry means the site is enabled by default.
- Hostnames are compared exactly; there is no subdomain inheritance, path rule, or port-specific rule.
- The stored state survives page reloads and Firefox restarts.

## Behaviour while disabled

- Existing Ygana-generated `<ruby class="ygana-ruby">` elements are unwrapped back to plain text.
- No annotation runs, the tokenizer is not loaded, and no page observer runs until the site is enabled again.

## Permissions

- `storage` persists the per-site overrides.
- `tabs` reads the active tab URL for the toolbar badge and title and toggling.
