import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import {
  SITE_STATE_MESSAGE,
  actionTitleFor,
  badgeTextFor,
  hostnameFromUrl,
  isSiteSetMessage,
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

  async function refreshActiveTab(): Promise<void> {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.id !== undefined) await refreshTab(tab.id, tab.url);
  }

  let toggleQueue: Promise<void> = Promise.resolve();

  function enqueueToggle(task: () => Promise<void>): Promise<void> {
    const run = toggleQueue.then(task, task);
    toggleQueue = run.catch(() => undefined);
    return run;
  }

  async function broadcastSiteState(
    hostname: string,
    enabled: boolean,
    extraTabId?: number,
  ): Promise<void> {
    const message: SiteStateMessage = {
      type: SITE_STATE_MESSAGE,
      hostname,
      enabled,
    };

    const tabs = await browser.tabs.query({});
    const targetIds = new Set<number>();
    if (extraTabId !== undefined) targetIds.add(extraTabId);
    for (const openTab of tabs) {
      if (openTab.id !== undefined && hostnameFromUrl(openTab.url) === hostname) {
        targetIds.add(openTab.id);
      }
    }

    await Promise.all(
      [...targetIds].map(async (tabId) => {
        await updateAction(tabId, hostname, enabled);
        try {
          await browser.tabs.sendMessage(tabId, message);
        } catch {
          return;
        }
      }),
    );
  }

  async function setSiteEnabled(hostname: string, enabled: boolean): Promise<void> {
    await store.setEnabled(hostname, enabled);
    await broadcastSiteState(hostname, enabled);
  }

  async function toggleActiveSite(): Promise<void> {
    await enqueueToggle(async () => {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      const hostname = hostnameFromUrl(tab?.url);
      if (!hostname) return;
      const enabled = await store.toggle(hostname);
      await broadcastSiteState(hostname, enabled);
    });
  }

  async function handleCommand(command: string): Promise<void> {
    if (command === "toggle-site") {
      await toggleActiveSite();
    } else if (command === "open-options") {
      await browser.runtime.openOptionsPage();
    }
  }

  browser.runtime.onInstalled.addListener(() =>
    refreshActiveTab().catch((err) => console.warn("[ygana]", err)),
  );
  browser.runtime.onStartup.addListener(() =>
    refreshActiveTab().catch((err) => console.warn("[ygana]", err)),
  );
  browser.tabs.onActivated.addListener(({ tabId }) =>
    browser.tabs
      .get(tabId)
      .then((tab) => refreshTab(tabId, tab.url))
      .catch((err) => console.warn("[ygana]", err)),
  );
  browser.windows.onFocusChanged.addListener(() =>
    refreshActiveTab().catch((err) => console.warn("[ygana]", err)),
  );
  browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.url !== undefined || changeInfo.status === "complete") {
      return refreshTab(tabId, tab.url).catch((err) => console.warn("[ygana]", err));
    }
    return undefined;
  });

  browser.commands.onCommand.addListener((command) =>
    handleCommand(command).catch((err) => console.warn("[ygana]", err)),
  );

  browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!isSiteSetMessage(message)) return undefined;
    void enqueueToggle(() => setSiteEnabled(message.hostname, message.enabled)).then(
      () => sendResponse({ enabled: message.enabled }),
      () => sendResponse({ error: true }),
    );
    return true;
  });

  void refreshActiveTab().catch((err) => console.warn("[ygana]", err));
});
