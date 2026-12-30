# Disable Ygana on a site

1. Open a page on the site you want to pause.
2. Click the Ygana toolbar button to open the popup. The **On/Off** tab shows the current hostname and a switch for this site. Turn the switch off: the status changes to off, the badge changes to `OFF`, and furigana Ygana added disappears immediately without reloading on every open tab for that exact hostname. Badges and titles on those tabs update to `OFF` too.
3. Reload the page or restart Firefox if you want; the site stays disabled. While it is disabled, new content added by the page is not annotated either.
4. Open the popup again and turn the switch on to re-enable the site. The status changes to on, the badge changes to `ON`, every open tab for that hostname is annotated immediately without reloading, and later page changes are annotated too.

The setting applies only to the exact hostname. Disabling `github.com` does not disable `gist.github.com` or another subdomain, and tabs on other hostnames stay unchanged.
