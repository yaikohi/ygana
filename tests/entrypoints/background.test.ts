import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { SITE_OVERRIDES_KEY, SITE_SET_MESSAGE, SITE_STATE_MESSAGE } from "../../src/core/site-state";
import background from "../../src/entrypoints/background";

function sendMessage() {
  return vi.spyOn(fakeBrowser.tabs, "sendMessage").mockResolvedValue(undefined);
}

describe("background entrypoint", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    fakeBrowser.reset();
    background.main();
  });

  it("refreshes badge and title for the active tab on activation", async () => {
    const enabledTab = await fakeBrowser.tabs.create({
      url: "https://github.com/user/repo",
      active: true,
    });
    expect(await fakeBrowser.action.getBadgeText({ tabId: enabledTab.id })).toBe("ON");
    expect(await fakeBrowser.action.getTitle({ tabId: enabledTab.id })).toContain("github.com");
    expect(await fakeBrowser.action.getTitle({ tabId: enabledTab.id })).toContain("ON");

    await fakeBrowser.storage.local.set({ [SITE_OVERRIDES_KEY]: { "github.com": false } });
    const disabledTab = await fakeBrowser.tabs.create({
      url: "https://github.com/user/other",
      active: true,
    });
    expect(await fakeBrowser.action.getBadgeText({ tabId: disabledTab.id })).toBe("OFF");
    expect(await fakeBrowser.action.getTitle({ tabId: disabledTab.id })).toContain("OFF");
  });

  it("persists a toolbar click, updates badges, and broadcasts to matching tabs", async () => {
    const send = sendMessage();
    const firstTab = await fakeBrowser.tabs.create({ url: "https://github.com/a", active: true });
    const secondTab = await fakeBrowser.tabs.create({ url: "https://github.com/b" });
    const otherTab = await fakeBrowser.tabs.create({ url: "https://gist.github.com/c" });

    await fakeBrowser.action.onClicked.trigger(firstTab);

    expect((await fakeBrowser.storage.local.get(SITE_OVERRIDES_KEY))[SITE_OVERRIDES_KEY]).toEqual({
      "github.com": false,
    });
    expect(send).toHaveBeenCalledTimes(2);
    const messagedTabIds = send.mock.calls.map((call) => call[0]).sort();
    expect(messagedTabIds).toEqual([firstTab.id, secondTab.id].sort());
    for (const call of send.mock.calls) {
      expect(call[1]).toEqual({
        type: SITE_STATE_MESSAGE,
        hostname: "github.com",
        enabled: false,
      });
    }
    for (const tab of [firstTab, secondTab]) {
      expect(await fakeBrowser.action.getBadgeText({ tabId: tab.id })).toBe("OFF");
      expect(await fakeBrowser.action.getTitle({ tabId: tab.id })).toContain("OFF");
    }
    expect(await fakeBrowser.action.getBadgeText({ tabId: otherTab.id })).toBe("");
  });

  it("prevents losing a toggle when two tabs click rapidly on the same hostname", async () => {
    const send = sendMessage();
    const firstTab = await fakeBrowser.tabs.create({ url: "https://github.com/a", active: true });
    const secondTab = await fakeBrowser.tabs.create({ url: "https://github.com/b" });
    const otherTab = await fakeBrowser.tabs.create({ url: "https://gist.github.com/c" });

    await Promise.all([
      fakeBrowser.action.onClicked.trigger(firstTab),
      fakeBrowser.action.onClicked.trigger(secondTab),
    ]);

    expect((await fakeBrowser.storage.local.get(SITE_OVERRIDES_KEY))[SITE_OVERRIDES_KEY]).toEqual({
      "github.com": true,
    });
    for (const tab of [firstTab, secondTab]) {
      expect(await fakeBrowser.action.getBadgeText({ tabId: tab.id })).toBe("ON");
      expect(await fakeBrowser.action.getTitle({ tabId: tab.id })).toContain("ON");
    }
    expect(await fakeBrowser.action.getBadgeText({ tabId: otherTab.id })).toBe("");

    const messages = send.mock.calls.map((call) => {
      if (call[1] && typeof call[1] === "object") return call[1] as { hostname?: string; enabled?: boolean };
      return {};
    });
    expect(messages.filter((message) => message.hostname === "gist.github.com")).toEqual([]);
    expect(messages.filter((message) => message.enabled === false)).toHaveLength(2);
    expect(messages.filter((message) => message.enabled === true)).toHaveLength(2);
    expect(messages.slice(-2).map((message) => message.enabled)).toEqual([true, true]);
  });

  it("applies a site setting from the popup and broadcasts to matching tabs", async () => {
    const send = sendMessage();
    const firstTab = await fakeBrowser.tabs.create({ url: "https://github.com/a", active: true });
    const secondTab = await fakeBrowser.tabs.create({ url: "https://github.com/b" });
    const otherTab = await fakeBrowser.tabs.create({ url: "https://gist.github.com/c" });

    const responses = await fakeBrowser.runtime.onMessage.trigger(
      { type: SITE_SET_MESSAGE, hostname: "github.com", enabled: false },
      {},
      () => {},
    );

    expect(responses).toEqual([{ enabled: false }]);
    expect((await fakeBrowser.storage.local.get(SITE_OVERRIDES_KEY))[SITE_OVERRIDES_KEY]).toEqual({
      "github.com": false,
    });
    expect(send.mock.calls.map((call) => call[0]).sort()).toEqual(
      [firstTab.id, secondTab.id].sort(),
    );
    for (const call of send.mock.calls) {
      expect(call[1]).toEqual({
        type: SITE_STATE_MESSAGE,
        hostname: "github.com",
        enabled: false,
      });
    }
    for (const tab of [firstTab, secondTab]) {
      expect(await fakeBrowser.action.getBadgeText({ tabId: tab.id })).toBe("OFF");
      expect(await fakeBrowser.action.getTitle({ tabId: tab.id })).toContain("OFF");
    }
    expect(await fakeBrowser.action.getBadgeText({ tabId: otherTab.id })).toBe("");
  });
});
