import { browser } from "wxt/browser";
import { SITE_SET_MESSAGE } from "../../core/site-state";
import { VOCABULARY_KEY } from "../../core/vocabulary";
import { createAppearanceStore } from "../../dom/appearance-store";
import { initAppearanceForm } from "../../dom/appearance-form";
import { downloadText } from "../../dom/download";
import { mountFlashcards } from "../../dom/flashcards";
import { initPopup } from "../../dom/popup";
import { createSiteStore } from "../../dom/site-store";
import { createVocabularyStore } from "../../dom/vocabulary-store";
import "../../styles/popup.css";
import "../../styles/flashcards.css";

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
    const response = await browser.runtime.sendMessage({
      type: SITE_SET_MESSAGE,
      hostname,
      enabled,
    });
    if (response?.enabled !== enabled) {
      throw new Error("Unexpected site setting response");
    }
  },
  openOptions(hostname) {
    if (hostname) {
      void browser.tabs.create({
        url: `${browser.runtime.getURL("/options.html")}?site=${encodeURIComponent(hostname)}`,
      });
      return;
    }
    void browser.runtime.openOptionsPage();
  },
}).catch((err) => console.warn("[ygana]", err));

const flashcardsRoot = document.getElementById("flashcards-root");
if (flashcardsRoot) {
  mountFlashcards(flashcardsRoot, {
    store: createVocabularyStore(browser.storage.local),
    surface: "quick",
    openManager() {
      void browser.tabs.create({ url: browser.runtime.getURL("/flashcards.html") });
    },
    download: downloadText,
    subscribe(listener) {
      const handler: Parameters<typeof browser.storage.onChanged.addListener>[0] = (
        changes,
        areaName,
      ) => {
        if (areaName === "local" && changes[VOCABULARY_KEY]) listener();
      };
      browser.storage.onChanged.addListener(handler);
      return () => browser.storage.onChanged.removeListener(handler);
    },
  });
}

const reveal = (): void => document.documentElement.classList.add("theme-ready");
const revealTimer = setTimeout(reveal, 1200);
void initAppearanceForm(document, createAppearanceStore(browser.storage.local))
  .catch((err) => {
    console.warn("[ygana]", err);
    reveal();
  })
  .finally(() => clearTimeout(revealTimer));
