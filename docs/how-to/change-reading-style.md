# Change the reading style

Ygana offers three reading styles so furigana can stay discreet on dense pages or be easier to scan.

1. Open Ygana's controls from the toolbar:
   - Click the Ygana toolbar button and use **Reading style** in the **Reading** tab, or open the full options page with **More appearance settings** (or the header **Options** link).
   - You can also open `about:addons`, select **Ygana**, and choose **Preferences** (or **Options**), or open `about:debugging#/runtime/this-firefox`, find Ygana, and choose **Options**.
2. Under **Reading style**, choose **Compact**, **Comfortable** (default), or **Large**.
3. The **Preview** updates immediately. Changes save automatically in either surface, and open tabs update their reading size and spacing without reloading.

| Style       | Font size | Weight | Inline padding | Radius | Block-end clearance |
| ----------- | --------- | ------ | -------------- | ------ | ------------------- |
| Compact     | `0.55em`  | `500`  | `0.14em`       | `2px`  | `0.22em`            |
| Comfortable | `0.62em`  | `600`  | `0.22em`       | `3px`  | `0.32em`            |
| Large       | `0.72em`  | `700`  | `0.30em`       | `4px`  | `0.42em`            |

Spacing follows the page's writing direction: in horizontal text these values apply as left/right padding and bottom clearance, while in vertical-writing (`vertical-rl` or `vertical-lr`) pages the same values apply as top/bottom padding and clearance along the block direction, with readings sitting on the over side of the base text.

In hover-only mode, hidden readings still reserve layout space at every preset, so revealing one does not shift the page. Use **Reset to defaults** in the options page to restore Comfortable (the popup Reading tab intentionally has no reset control). The setting is stored locally as `readingStyle` inside the `appearance` object and survives page reloads and Firefox restarts; on-page readings read it through the `--ygana-reading-size`, `--ygana-reading-weight`, `--ygana-reading-padding-inline`, `--ygana-reading-radius`, and `--ygana-reading-clearance` CSS custom properties. See [Toolbar action and storage](../reference/toolbar-and-storage.md) for the storage schema and defaults.
