import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import {
  SITE_STATE_MESSAGE,
  actionTitleFor,
  badgeTextFor,
  hostnameFromUrl,
  type SiteStateMessage,
} from "../core/site-state";
import { createSiteStore } from "../dom/site-store";

export default defineBackground(() => {
  const store = createSiteStore(browser.storage.local);

  async function updateAction(tabId: number, hostname: string, enabled: boolean): Promise<void> {
    await browser.action.setBadgeText({ tabId, text: badgeTextFor(enabled) });
    await browser.action.setTitle({ tabId, title: actionTitleFor(hostname, enabled) });
  }

  async function refreshTab(tabId: number, url: string | undefined): Promise<void> {
    const hostname = hostnameFromUrl(url);
    if (!hostname) {
      await browser.action.setBadgeText({ tabId, text: "" });
      await browser.action.setTitle({ tabId, title: "Ygana" });
      return;
    }
    const enabled = await store.isEnabled(hostname);
    await updateAction(tabId, hostname, enabled);
  }

  function refreshTabSafely(tabId: number, url: string | undefined): void {
    void refreshTab(tabId, url).catch((err) => console.warn("[ygana]", err));
  }

  async function refreshActiveTab(): Promise<void> {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.id !== undefined) refreshTabSafely(tab.id, tab.url);
  }

  browser.runtime.onInstalled.addListener(() => {
    void refreshActiveTab().catch((err) => console.warn("[ygana]", err));
  });
  browser.runtime.onStartup.addListener(() => {
    void refreshActiveTab().catch((err) => console.warn("[ygana]", err));
  });
  browser.tabs.onActivated.addListener(({ tabId }) => {
    void browser.tabs
      .get(tabId)
      .then((tab) => refreshTabSafely(tabId, tab.url))
      .catch((err) => console.warn("[ygana]", err));
  });
  browser.windows.onFocusChanged.addListener(() => {
    void refreshActiveTab().catch((err) => console.warn("[ygana]", err));
  });
  browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.url !== undefined || changeInfo.status === "complete") {
      refreshTabSafely(tabId, tab.url);
    }
  });

  browser.action.onClicked.addListener((tab) => {
    void (async () => {
      const tabId = tab.id;
      if (tabId === undefined) return;
      const hostname = hostnameFromUrl(tab.url);
      if (!hostname) return;
      const enabled = !(await store.isEnabled(hostname));
      await store.setEnabled(hostname, enabled);
      await updateAction(tabId, hostname, enabled);
      const message: SiteStateMessage = {
        type: SITE_STATE_MESSAGE,
        hostname,
        enabled,
      };
      try {
        await browser.tabs.sendMessage(tabId, message);
      } catch {
        return;
      }
    })().catch((err) => console.warn("[ygana]", err));
  });

  void refreshActiveTab().catch((err) => console.warn("[ygana]", err));
});
