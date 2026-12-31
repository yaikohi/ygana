import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import {
  APPEARANCE_KEY,
  APPEARANCE_VERSION,
  DEFAULT_APPEARANCE,
  type AppearanceSettings,
} from "../../src/core/appearance";
import { createAppearanceStore, type AppearanceStore } from "../../src/dom/appearance-store";
import { initAppearanceForm } from "../../src/dom/appearance-form";
import { READING_SIZE_VAR, READING_WEIGHT_VAR } from "../../src/dom/reading-style";
import { activateTab, initPopup, type PopupRuntime } from "../../src/dom/popup";

const popupHtml = readFileSync(resolve(process.cwd(), "src/entrypoints/popup/index.html"), "utf-8");

function parsePopup(): Document {
  return new DOMParser().parseFromString(popupHtml, "text/html");
}

async function settle(): Promise<void> {
  for (let i = 0; i < 12; i++) await Promise.resolve();
}

function createRuntime(overrides: Partial<PopupRuntime> = {}): PopupRuntime {
  return {
    getActiveTab: vi.fn(async () => ({ url: "https://example.com/article" })),
    getSiteEnabled: vi.fn(async () => true),
    setSiteEnabled: vi.fn(async () => undefined),
    openOptions: vi.fn(),
    ...overrides,
  };
}

describe("popup", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    fakeBrowser.reset();
  });

  it("ships a WXT popup with Reading and Vocabulary tabs, Options link, and a persistent site row", () => {
    const doc = parsePopup();
    const tabs = [...doc.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    expect(tabs.map((tab) => tab.dataset.tab)).toEqual(["reading", "vocabulary"]);
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(["Reading", "Vocabulary"]);
    expect(doc.querySelectorAll('[role="tabpanel"]')).toHaveLength(2);
    expect(doc.querySelector("#tab-reading")?.getAttribute("aria-selected")).toBe("true");
    expect(doc.querySelector("#tab-vocabulary")?.getAttribute("aria-selected")).toBe("false");
    expect(doc.querySelector<HTMLElement>("#panel-reading")?.hidden).toBe(false);
    expect(doc.querySelector<HTMLElement>("#panel-vocabulary")?.hidden).toBe(true);
    expect(
      doc.querySelector<HTMLElement>("#panel-vocabulary #flashcards-root")?.dataset.surface,
    ).toBe("quick");
    expect(
      doc.querySelector("#panel-vocabulary #flashcards-root")?.querySelector("input, button"),
    ).toBeNull();
    expect(doc.querySelector("#open-options")?.textContent).toBe("Options");
    expect(doc.body.textContent).not.toContain("Changes save automatically.");

    const siteRow = doc.querySelector<HTMLElement>("#site-row");
    const tablist = doc.querySelector<HTMLElement>('[role="tablist"]');
    expect(siteRow).not.toBeNull();
    expect(tablist).not.toBeNull();
    expect(
      siteRow &&
        tablist &&
        siteRow.compareDocumentPosition(tablist) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(siteRow?.textContent).toContain("Current site");
    expect(siteRow?.querySelector("#site-host")).not.toBeNull();
    const siteSwitch = siteRow?.querySelector<HTMLInputElement>("#site-enabled");
    expect(siteSwitch?.getAttribute("aria-label")).toBe("Enable Ygana on this site");
    expect(siteRow?.textContent).toContain(
      "Applies to this hostname only. Changes update open tabs.",
    );
    expect(doc.body.textContent).not.toContain("Enable on this site");

    const readingPanel = doc.querySelector<HTMLElement>("#panel-reading");
    expect(readingPanel?.querySelector("#appearance-form")).not.toBeNull();
    expect(readingPanel?.querySelector("#preview")).not.toBeNull();
    expect(readingPanel?.querySelector("#hover-only")).not.toBeNull();
    expect(
      readingPanel?.querySelector<HTMLElement>("#hover-only")?.closest("label")?.textContent,
    ).toContain("Show readings only on hover or focus");
    const styles = [
      ...(readingPanel?.querySelectorAll<HTMLInputElement>('input[name="readingStyle"]') ?? []),
    ];
    expect(styles.map((input) => input.value)).toEqual(["compact", "comfortable", "large"]);
    expect(styles.map((input) => input.closest("label")?.textContent?.trim())).toEqual([
      "Compact",
      "Comfortable",
      "Large",
    ]);
    expect(readingPanel?.querySelector("#more-appearance-settings")?.textContent).toBe(
      "More appearance settings",
    );
    expect(readingPanel?.querySelector('input[name="theme"]')).toBeNull();
    expect(readingPanel?.querySelector('input[name="readingScript"]')).toBeNull();
    expect(readingPanel?.querySelector("#light-color")).toBeNull();
    expect(readingPanel?.querySelector("#dark-color")).toBeNull();
    expect(readingPanel?.querySelector("#show-individual-kanji")).toBeNull();
    expect(readingPanel?.querySelector("#reset-defaults")).toBeNull();

    const root = doc.querySelector("#flashcards-root");
    expect(root).not.toBeNull();
    expect(root?.querySelector("#fc-clear-history")).toBeNull();
    expect(root?.querySelector("#fc-export-button")).toBeNull();
  });

  it("shows the current site setting and saves a toggle through the runtime", async () => {
    const runtime = createRuntime();
    const doc = parsePopup();
    await initPopup(doc, runtime);

    expect(doc.getElementById("site-host")?.textContent).toBe("example.com");
    expect(doc.querySelector<HTMLElement>("#site-controls")?.hidden).toBe(false);
    expect(doc.querySelector<HTMLElement>("#site-unsupported")?.hidden).toBe(true);
    const checkbox = doc.querySelector<HTMLInputElement>("#site-enabled");
    expect(checkbox?.disabled).toBe(false);
    expect(checkbox?.checked).toBe(true);
    expect(doc.getElementById("site-status")?.textContent).toBe("On for this site");

    if (!checkbox) throw new Error("missing site switch");
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect(runtime.setSiteEnabled).toHaveBeenCalledWith("example.com", false);
    expect(checkbox.checked).toBe(false);
    expect(checkbox.disabled).toBe(false);
    expect(doc.getElementById("site-status")?.textContent).toBe("Off for this site");
    expect(doc.getElementById("site-status")?.dataset.state).toBe("success");
  });

  it("keeps the current site row and controls available across both tabs", async () => {
    const runtime = createRuntime();
    const doc = parsePopup();
    await initPopup(doc, runtime);

    const vocabulary = doc.querySelector<HTMLButtonElement>("#tab-vocabulary");
    const reading = doc.querySelector<HTMLButtonElement>("#tab-reading");
    if (!vocabulary || !reading) throw new Error("missing tabs");
    vocabulary.dispatchEvent(new Event("click", { bubbles: true }));

    expect(doc.querySelector("#tab-vocabulary")?.getAttribute("aria-selected")).toBe("true");
    expect(doc.querySelector<HTMLElement>("#panel-vocabulary")?.hidden).toBe(false);
    expect(doc.querySelector<HTMLElement>("#panel-reading")?.hidden).toBe(true);
    expect(doc.querySelector<HTMLElement>("#site-row")?.hidden).toBe(false);
    expect(doc.getElementById("site-host")?.textContent).toBe("example.com");
    expect(doc.querySelector<HTMLElement>("#site-controls")?.hidden).toBe(false);
    expect(doc.querySelector<HTMLInputElement>("#site-enabled")?.checked).toBe(true);
    expect(doc.getElementById("site-status")?.textContent).toBe("On for this site");
    expect(doc.getElementById("site-hint")?.hidden).toBe(false);

    const checkbox = doc.querySelector<HTMLInputElement>("#site-enabled");
    if (!checkbox) throw new Error("missing site switch");
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(runtime.setSiteEnabled).toHaveBeenCalledWith("example.com", false);

    reading.dispatchEvent(new Event("click", { bubbles: true }));
    expect(doc.querySelector("#tab-reading")?.getAttribute("aria-selected")).toBe("true");
    expect(doc.querySelector<HTMLElement>("#panel-reading")?.hidden).toBe(false);
    expect(doc.querySelector<HTMLElement>("#panel-vocabulary")?.hidden).toBe(true);
    expect(doc.getElementById("site-host")?.textContent).toBe("example.com");
    expect(doc.getElementById("site-status")?.textContent).toBe("Off for this site");
  });

  it("reverts the switch and announces an error when saving fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const runtime = createRuntime({
      setSiteEnabled: async () => {
        throw new Error("background unavailable");
      },
    });
    const doc = parsePopup();
    await initPopup(doc, runtime);
    const checkbox = doc.querySelector<HTMLInputElement>("#site-enabled");
    if (!checkbox) throw new Error("missing site switch");

    checkbox.checked = false;
    checkbox.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect(checkbox.checked).toBe(true);
    expect(checkbox.disabled).toBe(false);
    const status = doc.getElementById("site-status");
    expect(status?.textContent).toBe("Could not save. Your saved setting is unchanged.");
    expect(status?.dataset.state).toBe("error");
    expect(status?.getAttribute("role")).toBe("alert");
    expect(status?.getAttribute("aria-live")).toBe("assertive");
  });

  it("offers an explicit retry when the site setting fails to load", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    let attempts = 0;
    const runtime = createRuntime({
      getSiteEnabled: async () => {
        attempts += 1;
        if (attempts === 1) throw new Error("storage unavailable");
        return false;
      },
    });
    const doc = parsePopup();
    await initPopup(doc, runtime);

    expect(doc.getElementById("site-host")?.textContent).toBe("Unavailable");
    expect(doc.querySelector<HTMLElement>("#site-controls")?.hidden).toBe(true);
    const error = doc.getElementById("site-error");
    expect(error?.hidden).toBe(false);
    expect(error?.getAttribute("role")).toBe("alert");
    expect(doc.getElementById("site-error-message")?.textContent).toBe(
      "Could not load this site's setting.",
    );
    const retry = doc.querySelector<HTMLButtonElement>("#site-retry");
    expect(retry?.textContent).toBe("Try again");
    expect(retry?.disabled).toBe(false);

    retry?.dispatchEvent(new Event("click", { bubbles: true }));
    await settle();

    expect(attempts).toBe(2);
    expect(doc.getElementById("site-host")?.textContent).toBe("example.com");
    expect(error?.hidden).toBe(true);
    expect(doc.querySelector<HTMLElement>("#site-controls")?.hidden).toBe(false);
    expect(doc.querySelector<HTMLInputElement>("#site-enabled")?.checked).toBe(false);
  });

  it("explains when the active tab has no http or https hostname and keeps both tabs usable", async () => {
    const runtime = createRuntime({ getActiveTab: async () => ({ url: "about:blank" }) });
    const doc = parsePopup();
    await initPopup(doc, runtime);

    expect(doc.getElementById("site-host")?.textContent).toBe("Not a web page");
    expect(doc.querySelector<HTMLElement>("#site-controls")?.hidden).toBe(true);
    const unsupported = doc.getElementById("site-unsupported");
    expect(unsupported?.hidden).toBe(false);
    expect(unsupported?.textContent).toContain("http and https");
    expect(doc.querySelector<HTMLInputElement>("#site-enabled")?.disabled).toBe(true);
    expect(runtime.getSiteEnabled).not.toHaveBeenCalled();

    const vocabulary = doc.querySelector<HTMLButtonElement>("#tab-vocabulary");
    const reading = doc.querySelector<HTMLButtonElement>("#tab-reading");
    vocabulary?.dispatchEvent(new Event("click", { bubbles: true }));
    expect(doc.querySelector<HTMLElement>("#panel-vocabulary")?.hidden).toBe(false);
    reading?.dispatchEvent(new Event("click", { bubbles: true }));
    expect(doc.querySelector<HTMLElement>("#panel-reading")?.hidden).toBe(false);
  });

  it("switches tabs with clicks and arrow keys and opens options from both buttons", async () => {
    const runtime = createRuntime();
    const doc = parsePopup();
    await initPopup(doc, runtime);
    const tablist = doc.querySelector<HTMLElement>('[role="tablist"]');
    const vocabulary = doc.querySelector<HTMLButtonElement>("#tab-vocabulary");
    if (!tablist || !vocabulary) throw new Error("missing tabs");

    vocabulary.dispatchEvent(new Event("click", { bubbles: true }));
    expect(doc.querySelector("#tab-vocabulary")?.getAttribute("aria-selected")).toBe("true");
    expect(doc.querySelector<HTMLElement>("#panel-vocabulary")?.hidden).toBe(false);
    expect(doc.querySelector<HTMLElement>("#panel-reading")?.hidden).toBe(true);
    expect(tablist.style.getPropertyValue("--tab-index")).toBe("1");
    expect(tablist.style.getPropertyValue("--tab-x")).toBe("75%");

    tablist.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(doc.querySelector("#tab-reading")?.getAttribute("aria-selected")).toBe("true");
    expect(tablist.style.getPropertyValue("--tab-index")).toBe("0");

    tablist.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    expect(doc.querySelector("#tab-vocabulary")?.getAttribute("aria-selected")).toBe("true");
    tablist.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(doc.querySelector("#tab-reading")?.getAttribute("aria-selected")).toBe("true");

    activateTab(doc, "vocabulary");
    expect(doc.querySelector("#tab-vocabulary")?.getAttribute("aria-selected")).toBe("true");

    doc
      .querySelector<HTMLButtonElement>("#open-options")
      ?.dispatchEvent(new Event("click", { bubbles: true }));
    doc
      .querySelector<HTMLButtonElement>("#more-appearance-settings")
      ?.dispatchEvent(new Event("click", { bubbles: true }));
    expect(runtime.openOptions).toHaveBeenCalledTimes(2);
    expect(runtime.openOptions).toHaveBeenLastCalledWith("example.com");
  });

  it("powers the Reading tab with the shared appearance form and saves only its controls", async () => {
    const stored: AppearanceSettings = {
      ...DEFAULT_APPEARANCE,
      theme: "dark",
      lightColor: "#123456",
      darkColor: "#abcdef",
      readingScript: "katakana",
      readingStyle: "large",
      hoverOnly: true,
      showIndividualKanji: false,
    };
    await fakeBrowser.storage.local.set({ [APPEARANCE_KEY]: stored });
    const doc = parsePopup();
    expect(doc.documentElement.classList.contains("theme-ready")).toBe(false);
    await initAppearanceForm(doc, createAppearanceStore(fakeBrowser.storage.local));
    expect(doc.documentElement.classList.contains("theme-ready")).toBe(true);

    expect(doc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(
      doc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="large"]')?.checked,
    ).toBe(true);
    expect(doc.documentElement.dataset.theme).toBe("dark");
    expect(doc.querySelector<HTMLElement>("#preview")?.dataset.theme).toBe("dark");
    expect(doc.querySelector("#preview-reading")?.textContent).toBe("ジョウホウ");
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.72em");
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_WEIGHT_VAR)).toBe("700");

    const hoverOnly = doc.querySelector<HTMLInputElement>("#hover-only");
    if (!hoverOnly) throw new Error("missing hover-only checkbox");
    hoverOnly.checked = false;
    hoverOnly.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect((await fakeBrowser.storage.local.get(APPEARANCE_KEY))[APPEARANCE_KEY]).toEqual({
      ...stored,
      hoverOnly: false,
      version: APPEARANCE_VERSION,
    });
    expect(doc.querySelector("#preview-reading")?.textContent).toBe("ジョウホウ");
    expect(doc.querySelector("#status")?.textContent).toBe("Saved.");

    const compact = doc.querySelector<HTMLInputElement>(
      'input[name="readingStyle"][value="compact"]',
    );
    if (!compact) throw new Error("missing compact reading style radio");
    compact.checked = true;
    compact.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect((await fakeBrowser.storage.local.get(APPEARANCE_KEY))[APPEARANCE_KEY]).toEqual({
      ...stored,
      hoverOnly: false,
      readingStyle: "compact",
      version: APPEARANCE_VERSION,
    });
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.55em");
    expect(doc.querySelector<HTMLElement>("#preview")?.dataset.theme).toBe("dark");
    expect(doc.querySelector("#preview-reading")?.textContent).toBe("ジョウホウ");
  });

  it("retries a failed Reading load and restores last saved values when a partial save fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    let attempts = 0;
    const saved: AppearanceSettings = {
      ...DEFAULT_APPEARANCE,
      theme: "dark",
      readingScript: "katakana",
      readingStyle: "large",
      hoverOnly: true,
      showIndividualKanji: false,
    };
    const store: AppearanceStore = {
      get: async () => {
        attempts += 1;
        if (attempts === 1) throw new Error("storage offline");
        return saved;
      },
      save: async () => {
        throw new Error("disk full");
      },
    };
    const doc = parsePopup();
    const initial = await initAppearanceForm(doc, store);

    expect(initial).toEqual(DEFAULT_APPEARANCE);
    expect(doc.querySelector<HTMLInputElement>("#hover-only")?.disabled).toBe(false);
    expect(doc.querySelector("#load-error")?.hasAttribute("hidden")).toBe(false);

    const retry = doc.querySelector<HTMLButtonElement>("#retry-load");
    if (!retry) throw new Error("missing retry button");
    retry.dispatchEvent(new Event("click", { bubbles: true }));
    await settle();

    expect(attempts).toBe(2);
    expect(doc.querySelector("#load-error")?.hasAttribute("hidden")).toBe(true);
    expect(doc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(
      doc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="large"]')?.checked,
    ).toBe(true);
    expect(doc.querySelector<HTMLElement>("#preview")?.dataset.theme).toBe("dark");
    expect(doc.querySelector("#preview-reading")?.textContent).toBe("ジョウホウ");

    const hoverOnly = doc.querySelector<HTMLInputElement>("#hover-only");
    if (!hoverOnly) throw new Error("missing hover-only checkbox");
    hoverOnly.checked = false;
    hoverOnly.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect(doc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(
      doc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="large"]')?.checked,
    ).toBe(true);
    expect(doc.querySelector<HTMLElement>("#preview")?.dataset.theme).toBe("dark");
    expect(doc.querySelector("#preview-reading")?.textContent).toBe("ジョウホウ");
    const status = doc.getElementById("status");
    expect(status?.textContent).toBe("Could not save settings. Previous settings restored.");
    expect(status?.dataset.state).toBe("error");
    expect(status?.getAttribute("role")).toBe("alert");
    expect(status?.getAttribute("aria-live")).toBe("assertive");
  });
});
