import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import {
  SITE_OVERRIDES_KEY,
  SITE_SET_MESSAGE,
  SITE_STATE_MESSAGE,
} from "../../src/core/site-state";
import background from "../../src/entrypoints/background";

function sendMessage() {
  return vi.spyOn(fakeBrowser.tabs, "sendMessage").mockResolvedValue(undefined);
}

function installCommandEvent() {
  const listeners: Array<(command: string) => unknown> = [];
  Object.defineProperty(fakeBrowser.commands, "onCommand", {
    configurable: true,
    value: {
      addListener(listener: (command: string) => unknown) {
        listeners.push(listener);
      },
    },
  });
  return {
    async trigger(command: string) {
      await Promise.all(listeners.map((listener) => listener(command)));
    },
  };
}

describe("background entrypoint", () => {
  let commands: ReturnType<typeof installCommandEvent>;

  beforeEach(async () => {
    vi.restoreAllMocks();
    fakeBrowser.reset();
    commands = installCommandEvent();
    background.main();
    await fakeBrowser.windows.create({ focused: true });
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

  it("serializes rapid popup site changes and delivers broadcasts in order", async () => {
    const send = sendMessage();
    const firstTab = await fakeBrowser.tabs.create({ url: "https://github.com/a", active: true });
    const secondTab = await fakeBrowser.tabs.create({ url: "https://github.com/b" });
    const otherTab = await fakeBrowser.tabs.create({ url: "https://gist.github.com/c" });

    const responses = await Promise.all([
      fakeBrowser.runtime.sendMessage({
        type: SITE_SET_MESSAGE,
        hostname: "github.com",
        enabled: false,
      }),
      fakeBrowser.runtime.sendMessage({
        type: SITE_SET_MESSAGE,
        hostname: "github.com",
        enabled: true,
      }),
    ]);

    expect(responses).toEqual([{ enabled: false }, { enabled: true }]);
    expect((await fakeBrowser.storage.local.get(SITE_OVERRIDES_KEY))[SITE_OVERRIDES_KEY]).toEqual({
      "github.com": true,
    });
    for (const tab of [firstTab, secondTab]) {
      expect(await fakeBrowser.action.getBadgeText({ tabId: tab.id })).toBe("ON");
      expect(await fakeBrowser.action.getTitle({ tabId: tab.id })).toContain("ON");
    }
    expect(await fakeBrowser.action.getBadgeText({ tabId: otherTab.id })).toBe("");

    const messages = send.mock.calls.map((call) => {
      if (call[1] && typeof call[1] === "object")
        return call[1] as { hostname?: string; enabled?: boolean };
      return {};
    });
    expect(messages.filter((message) => message.hostname === "gist.github.com")).toEqual([]);
    expect(messages.filter((message) => message.enabled === false)).toHaveLength(2);
    expect(messages.filter((message) => message.enabled === true)).toHaveLength(2);
    expect(messages.slice(0, 2).map((message) => message.enabled)).toEqual([false, false]);
    expect(messages.slice(2, 4).map((message) => message.enabled)).toEqual([true, true]);
  });

  it("applies a site setting from the popup and broadcasts to matching tabs", async () => {
    const send = sendMessage();
    const firstTab = await fakeBrowser.tabs.create({ url: "https://github.com/a", active: true });
    const secondTab = await fakeBrowser.tabs.create({ url: "https://github.com/b" });
    const otherTab = await fakeBrowser.tabs.create({ url: "https://gist.github.com/c" });

    const response = await fakeBrowser.runtime.sendMessage({
      type: SITE_SET_MESSAGE,
      hostname: "github.com",
      enabled: false,
    });

    expect(response).toEqual({ enabled: false });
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

  it("toggles the active hostname from the shortcut and broadcasts like the popup", async () => {
    const send = sendMessage();
    const firstTab = await fakeBrowser.tabs.create({ url: "https://github.com/a", active: true });
    const secondTab = await fakeBrowser.tabs.create({ url: "https://github.com/b" });
    const otherTab = await fakeBrowser.tabs.create({ url: "https://gist.github.com/c" });

    await commands.trigger("toggle-site");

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

    send.mockClear();
    await commands.trigger("toggle-site");

    expect((await fakeBrowser.storage.local.get(SITE_OVERRIDES_KEY))[SITE_OVERRIDES_KEY]).toEqual({
      "github.com": true,
    });
    for (const call of send.mock.calls) {
      expect(call[1]).toEqual({
        type: SITE_STATE_MESSAGE,
        hostname: "github.com",
        enabled: true,
      });
    }
    for (const tab of [firstTab, secondTab]) {
      expect(await fakeBrowser.action.getBadgeText({ tabId: tab.id })).toBe("ON");
      expect(await fakeBrowser.action.getTitle({ tabId: tab.id })).toContain("ON");
    }
  });

  it("does nothing when the active tab has no http or https hostname", async () => {
    const send = sendMessage();
    for (const url of ["about:blank", "moz-extension://extension-id/options.html", undefined]) {
      await fakeBrowser.tabs.create(url === undefined ? { active: true } : { url, active: true });

      await commands.trigger("toggle-site");

      expect(await fakeBrowser.storage.local.get(SITE_OVERRIDES_KEY)).toEqual({});
      expect(send).not.toHaveBeenCalled();
    }
  });

  it("serializes shortcut toggles with popup site changes", async () => {
    const send = sendMessage();
    const firstTab = await fakeBrowser.tabs.create({ url: "https://github.com/a", active: true });
    const secondTab = await fakeBrowser.tabs.create({ url: "https://github.com/b" });

    const popupResponse = fakeBrowser.runtime.sendMessage({
      type: SITE_SET_MESSAGE,
      hostname: "github.com",
      enabled: false,
    });
    const command = commands.trigger("toggle-site");
    expect(await popupResponse).toEqual({ enabled: false });
    await command;

    expect((await fakeBrowser.storage.local.get(SITE_OVERRIDES_KEY))[SITE_OVERRIDES_KEY]).toEqual({
      "github.com": true,
    });
    const messages = send.mock.calls.map((call) => call[1] as { enabled?: boolean });
    expect(messages).toHaveLength(4);
    expect(messages.slice(0, 2).map((message) => message.enabled)).toEqual([false, false]);
    expect(messages.slice(2, 4).map((message) => message.enabled)).toEqual([true, true]);
    for (const tab of [firstTab, secondTab]) {
      expect(await fakeBrowser.action.getBadgeText({ tabId: tab.id })).toBe("ON");
      expect(await fakeBrowser.action.getTitle({ tabId: tab.id })).toContain("ON");
    }
  });

  it("serializes rapid shortcut toggles without losing a toggle", async () => {
    sendMessage();
    await fakeBrowser.tabs.create({ url: "https://github.com/a", active: true });

    await Promise.all([commands.trigger("toggle-site"), commands.trigger("toggle-site")]);

    expect((await fakeBrowser.storage.local.get(SITE_OVERRIDES_KEY))[SITE_OVERRIDES_KEY]).toEqual({
      "github.com": true,
    });
  });

  it("opens options from the shortcut", async () => {
    const openOptions = vi.spyOn(fakeBrowser.runtime, "openOptionsPage").mockResolvedValue();
    await commands.trigger("open-options");
    expect(openOptions).toHaveBeenCalledTimes(1);
  });

  it("catches and logs command failures", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(fakeBrowser.runtime, "openOptionsPage").mockRejectedValue(new Error("options failed"));
    await commands.trigger("open-options");
    expect(warn).toHaveBeenCalledWith("[ygana]", expect.any(Error));
  });
});
