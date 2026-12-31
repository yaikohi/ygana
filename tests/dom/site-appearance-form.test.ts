import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  APPEARANCE_KEY,
  APPEARANCE_VERSION,
  DEFAULT_APPEARANCE,
  type AppearanceSettings,
} from "../../src/core/appearance";
import { SITE_APPEARANCES_KEY } from "../../src/core/site-appearance";
import { createAppearanceStore } from "../../src/dom/appearance-store";
import {
  createSiteAppearanceStore,
  type SiteAppearanceStore,
} from "../../src/dom/site-appearance-store";
import { initSiteAppearanceForm, readSiteAppearanceForm } from "../../src/dom/site-appearance-form";
import type { StorageArea } from "../../src/dom/site-store";

const optionsHtml = readFileSync(
  resolve(process.cwd(), "src/entrypoints/options/index.html"),
  "utf-8",
);

function memoryStorage(initial: Record<string, unknown> = {}) {
  const data: Record<string, unknown> = { ...initial };
  const storage: StorageArea = {
    async get(key) {
      return { [key]: data[key] };
    },
    async set(items) {
      Object.assign(data, items);
    },
  };
  return { storage, data };
}

function parseOptions(): Document {
  return new DOMParser().parseFromString(optionsHtml, "text/html");
}

async function settle(): Promise<void> {
  for (let i = 0; i < 12; i++) await Promise.resolve();
}

const globalSettings: AppearanceSettings = {
  ...DEFAULT_APPEARANCE,
  theme: "dark",
  lightColor: "#112233",
  darkColor: "#aabbcc",
  readingScript: "katakana",
  readingStyle: "large",
  hoverOnly: false,
  showIndividualKanji: true,
};

describe("site appearance form", () => {
  it("stays hidden until initialized, then loads resolved global values with the profile off", async () => {
    const { storage } = memoryStorage({
      [APPEARANCE_KEY]: { ...globalSettings, version: APPEARANCE_VERSION },
    });
    const doc = parseOptions();
    expect(doc.querySelector<HTMLElement>("#site-appearance-section")?.hidden).toBe(true);

    const siteStore = createSiteAppearanceStore(storage);
    const appearanceStore = createAppearanceStore(storage);
    await initSiteAppearanceForm(doc, siteStore, appearanceStore, "github.com");

    expect(doc.querySelector<HTMLElement>("#site-appearance-section")?.hidden).toBe(false);
    expect(doc.getElementById("site-appearance-host")?.textContent).toBe("github.com");
    expect(doc.querySelector<HTMLInputElement>("#site-profile-enabled")?.checked).toBe(false);
    expect(doc.querySelector<HTMLInputElement>("#site-light-color")?.value).toBe("#112233");
    expect(doc.querySelector<HTMLInputElement>("#site-light-color")?.disabled).toBe(true);
    expect(doc.querySelector<HTMLInputElement>("#site-dark-color")?.value).toBe("#aabbcc");
    expect(
      doc.querySelector<HTMLInputElement>('input[name="siteReadingScript"][value="katakana"]')
        ?.checked,
    ).toBe(true);
    expect(doc.querySelector<HTMLInputElement>("#site-hover-only")?.checked).toBe(false);
  });

  it("saves a full profile when enabled, updates it, and clears it when disabled", async () => {
    const { storage, data } = memoryStorage({
      [APPEARANCE_KEY]: { ...globalSettings, version: APPEARANCE_VERSION },
    });
    const doc = parseOptions();
    const siteStore = createSiteAppearanceStore(storage);
    const appearanceStore = createAppearanceStore(storage);
    await initSiteAppearanceForm(doc, siteStore, appearanceStore, "github.com");

    const profileEnabled = doc.querySelector<HTMLInputElement>("#site-profile-enabled");
    if (!profileEnabled) throw new Error("missing profile toggle");
    profileEnabled.checked = true;
    profileEnabled.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect(data[SITE_APPEARANCES_KEY]).toEqual({
      "github.com": {
        lightColor: "#112233",
        darkColor: "#aabbcc",
        readingScript: "katakana",
        hoverOnly: false,
      },
    });
    expect(doc.querySelector<HTMLInputElement>("#site-light-color")?.disabled).toBe(false);

    const lightColor = doc.querySelector<HTMLInputElement>("#site-light-color");
    if (!lightColor) throw new Error("missing site light color");
    lightColor.value = "#445566";
    lightColor.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(data[SITE_APPEARANCES_KEY]).toEqual({
      "github.com": {
        lightColor: "#445566",
        darkColor: "#aabbcc",
        readingScript: "katakana",
        hoverOnly: false,
      },
    });
    expect(doc.querySelector<HTMLInputElement>("#site-profile-enabled")?.checked).toBe(true);

    profileEnabled.checked = false;
    profileEnabled.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(data[SITE_APPEARANCES_KEY]).toEqual({});
    expect(doc.querySelector<HTMLInputElement>("#site-light-color")?.disabled).toBe(true);
    expect(doc.getElementById("site-status")?.textContent).toBe(
      "Using global appearance on this site.",
    );
  });

  it("reads only the site controls and falls back to the supplied global profile", () => {
    const doc = parseOptions();
    expect(readSiteAppearanceForm(doc, globalSettings)).toEqual({
      lightColor: "#112233",
      darkColor: "#aabbcc",
      readingScript: "katakana",
      hoverOnly: false,
    });
  });

  it("shows a retry when loading fails and restores the previous profile when saving fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    let attempts = 0;
    const saved = { lightColor: "#223344", hoverOnly: true };
    const storage = memoryStorage({
      [APPEARANCE_KEY]: { ...globalSettings, version: APPEARANCE_VERSION },
    }).storage;
    const siteStore: SiteAppearanceStore = {
      async get() {
        attempts += 1;
        if (attempts === 1) throw new Error("storage offline");
        return saved;
      },
      async save() {
        throw new Error("disk full");
      },
    };
    const doc = parseOptions();
    const appearanceStore = createAppearanceStore(storage);
    await initSiteAppearanceForm(doc, siteStore, appearanceStore, "github.com");

    expect(doc.querySelector<HTMLElement>("#site-load-error")?.hidden).toBe(false);
    expect(doc.querySelector<HTMLInputElement>("#site-light-color")?.disabled).toBe(true);
    doc
      .querySelector<HTMLButtonElement>("#site-retry-load")
      ?.dispatchEvent(new Event("click", { bubbles: true }));
    await settle();

    expect(attempts).toBe(2);
    expect(doc.querySelector<HTMLElement>("#site-load-error")?.hidden).toBe(true);
    expect(doc.querySelector<HTMLInputElement>("#site-profile-enabled")?.checked).toBe(true);
    expect(doc.querySelector<HTMLInputElement>("#site-light-color")?.value).toBe("#223344");
    expect(doc.querySelector<HTMLInputElement>("#site-hover-only")?.checked).toBe(true);

    const lightColor = doc.querySelector<HTMLInputElement>("#site-light-color");
    if (!lightColor) throw new Error("missing site light color");
    lightColor.value = "#556677";
    lightColor.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect(lightColor.value).toBe("#223344");
    expect(doc.querySelector<HTMLInputElement>("#site-profile-enabled")?.checked).toBe(true);
    expect(doc.getElementById("site-status")?.textContent).toBe(
      "Could not save this site's settings. Previous settings restored.",
    );
    expect(doc.getElementById("site-status")?.dataset.state).toBe("error");
  });
});
