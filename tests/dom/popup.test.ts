import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { createAppearanceStore } from "../../src/dom/appearance-store";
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

  it("ships a WXT popup entrypoint with On/Off, Visual, and Flashcards tabs", () => {
    const doc = parsePopup();
    const tabs = [...doc.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    expect(tabs.map((tab) => tab.dataset.tab)).toEqual(["onoff", "visual", "flashcards"]);
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(["On/Off", "Visual", "Flashcards"]);
    expect(doc.querySelectorAll('[role="tabpanel"]')).toHaveLength(3);
    expect(doc.querySelector("#tab-onoff")?.getAttribute("aria-selected")).toBe("true");
    expect(doc.querySelector<HTMLElement>("#panel-onoff")?.hidden).toBe(false);
    expect(doc.querySelector<HTMLElement>("#panel-visual")?.hidden).toBe(true);
    expect(doc.querySelector<HTMLElement>("#panel-flashcards")?.hidden).toBe(true);
    expect(
      doc.querySelector<HTMLElement>("#panel-flashcards #flashcards-root")?.dataset.surface,
    ).toBe("quick");
    expect(doc.querySelector("#panel-flashcards")?.querySelector("input, button")).toBeNull();
    expect(doc.querySelector("#open-options")?.textContent).toBe("All options");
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

  it("explains when the active tab has no http or https hostname", async () => {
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
  });

  it("switches tabs with clicks and arrow keys and opens the full options page", async () => {
    const runtime = createRuntime();
    const doc = parsePopup();
    await initPopup(doc, runtime);
    const tablist = doc.querySelector<HTMLElement>('[role="tablist"]');
    const visual = doc.querySelector<HTMLButtonElement>("#tab-visual");
    if (!tablist || !visual) throw new Error("missing tabs");

    visual.dispatchEvent(new Event("click", { bubbles: true }));
    expect(doc.querySelector("#tab-visual")?.getAttribute("aria-selected")).toBe("true");
    expect(doc.querySelector<HTMLElement>("#panel-visual")?.hidden).toBe(false);
    expect(doc.querySelector<HTMLElement>("#panel-onoff")?.hidden).toBe(true);
    expect(tablist.style.getPropertyValue("--tab-index")).toBe("1");

    tablist.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(doc.querySelector("#tab-flashcards")?.getAttribute("aria-selected")).toBe("true");
    expect(doc.querySelector<HTMLElement>("#panel-flashcards")?.hidden).toBe(false);
    expect(tablist.style.getPropertyValue("--tab-index")).toBe("2");

    tablist.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(doc.querySelector("#tab-onoff")?.getAttribute("aria-selected")).toBe("true");
    expect(tablist.style.getPropertyValue("--tab-index")).toBe("0");

    activateTab(doc, "visual");
    expect(doc.querySelector("#tab-visual")?.getAttribute("aria-selected")).toBe("true");

    doc
      .querySelector<HTMLButtonElement>("#open-options")
      ?.dispatchEvent(new Event("click", { bubbles: true }));
    expect(runtime.openOptions).toHaveBeenCalledTimes(1);
  });

  it("powers the Visual tab with the shared appearance form", async () => {
    const doc = parsePopup();
    expect(doc.documentElement.classList.contains("theme-ready")).toBe(false);
    await initAppearanceForm(doc, createAppearanceStore(fakeBrowser.storage.local));
    expect(doc.documentElement.classList.contains("theme-ready")).toBe(true);

    expect(doc.querySelector<HTMLInputElement>('input[name="theme"][value="light"]')?.checked).toBe(
      true,
    );
    expect(doc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(doc.querySelector<HTMLInputElement>("#show-individual-kanji")?.checked).toBe(true);
    expect(
      doc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="comfortable"]')
        ?.checked,
    ).toBe(true);
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.62em");
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_WEIGHT_VAR)).toBe("600");
    expect(doc.querySelector<HTMLInputElement>("#light-color")?.value).toBe("#0052a3");
    expect(doc.querySelector<HTMLInputElement>("#dark-color")?.value).toBe("#9ccaff");
    expect(doc.querySelector("#preview-reading")?.textContent).toBe("じょうほう");

    const dark = doc.querySelector<HTMLInputElement>('input[name="theme"][value="dark"]');
    if (!dark) throw new Error("missing dark radio");
    dark.checked = true;
    dark.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect(doc.documentElement.dataset.theme).toBe("dark");
    expect(doc.querySelector<HTMLElement>("#preview")?.dataset.theme).toBe("dark");

    const large = doc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="large"]');
    if (!large) throw new Error("missing large reading style radio");
    large.checked = true;
    large.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.72em");
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_WEIGHT_VAR)).toBe("700");
  });
});
