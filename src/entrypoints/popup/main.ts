import { browser } from "wxt/browser";
import { SITE_SET_MESSAGE } from "../../core/site-state";
import { createAppearanceStore } from "../../dom/appearance-store";
import { initAppearanceForm } from "../../dom/appearance-form";
import { initPopup } from "../../dom/popup";
import { createSiteStore } from "../../dom/site-store";
import "../../styles/popup.css";

const siteStore = createSiteStore(browser.storage.local);

void initPopup(document, {
  async getActiveTab() {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    return tab ? { url: tab.url } : undefined;
  },
  getSiteEnabled(hostname) {
    return siteStore.isEnabled(hostname);
  },
  async setSiteEnabled(hostname, enabled) {
    await browser.runtime.sendMessage({
      type: SITE_SET_MESSAGE,
      hostname,
      enabled,
    });
  },
  openOptions() {
    void browser.runtime.openOptionsPage();
  },
}).catch((err) => console.warn("[ygana]", err));

const reveal = (): void => document.documentElement.classList.add("theme-ready");
const revealTimer = setTimeout(reveal, 1200);
void initAppearanceForm(document, createAppearanceStore(browser.storage.local))
  .catch((err) => {
    console.warn("[ygana]", err);
    reveal();
  })
  .finally(() => clearTimeout(revealTimer));
