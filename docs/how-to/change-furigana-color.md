# Change the furigana color

Ygana uses a global furigana color for light and dark themes.

1. Open Ygana's options page from Firefox:
   - Open `about:addons`, select **Ygana**, and choose **Preferences** (or **Options**), or
   - Open `about:debugging#/runtime/this-firefox`, find Ygana, and choose **Options**.
2. Choose **Auto**, **Light**, or **Dark** under **Theme**:
   - **Auto** follows your system's light/dark preference, including changes while a page is open.
   - **Light** always uses the light-theme color.
   - **Dark** always uses the dark-theme color.
3. Under **Furigana colors**, pick the **Light theme furigana color** and **Dark theme furigana color** with the color inputs; the hex value appears beside each input and the **Preview** updates as you choose.
4. Changes save automatically. Open tabs update their furigana color immediately without reloading. Use **Reset to defaults** to restore all appearance and reading settings.

The defaults are `#0066cc` (`#06c`) for light and `#8ab4f8` for dark. Settings are stored locally and survive page reloads and Firefox restarts. See [Toolbar action and storage](../reference/toolbar-and-storage.md) for the storage schema and defaults.
