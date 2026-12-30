# Change the furigana color

Ygana uses a global furigana color for light and dark themes.

1. Open Ygana's controls from the toolbar:
   - Click the Ygana toolbar button and open the **Visual** tab in the popup, or click **All options** to open the full options page.
   - You can also open `about:addons`, select **Ygana**, and choose **Preferences** (or **Options**), or open `about:debugging#/runtime/this-firefox`, find Ygana, and choose **Options**.
2. Choose **Light** or **Dark** under **Theme**. The selected theme applies to the popup/options surfaces and to furigana and dictionary tooltips on web pages; it does not follow your system preference.
3. Under **Furigana colors**, pick the **Light theme furigana color** and **Dark theme furigana color** with the color inputs; the hex value appears beside each input and the **Preview** updates as you choose.
4. Changes save automatically in either the popup or the options page. Open tabs update their furigana color and dictionary tooltip theme immediately without reloading. Use **Reset appearance** in the popup or **Reset to defaults** in options to restore all appearance and reading settings.

The defaults are `#0066cc` (`#06c`) for light and `#8ab4f8` for dark. Settings are stored locally and survive page reloads and Firefox restarts. See [Toolbar action and storage](../reference/toolbar-and-storage.md) for the storage schema and defaults.
