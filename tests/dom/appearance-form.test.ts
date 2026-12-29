import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { APPEARANCE_KEY, APPEARANCE_VERSION } from "../../src/core/appearance";
import { createAppearanceStore } from "../../src/dom/appearance-store";
import { initAppearanceForm } from "../../src/dom/appearance-form";

const optionsHtml = readFileSync(
  resolve(process.cwd(), "src/entrypoints/options/index.html"),
  "utf-8",
);

function parseOptionsPage(): Document {
  const doc = new DOMParser().parseFromString(optionsHtml, "text/html");
  return doc;
}

async function settle(): Promise<void> {
  for (let i = 0; i < 8; i++) await Promise.resolve();
}

describe("options appearance form", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    fakeBrowser.reset();
  });

  it("provides labelled appearance controls and a WXT options page entrypoint", () => {
    const doc = parseOptionsPage();
    expect(optionsHtml).toContain('name="manifest.open_in_tab"');

    for (const value of ["auto", "light", "dark"]) {
      const radio = doc.querySelector<HTMLInputElement>(`input[name="theme"][value="${value}"]`);
      expect(radio).not.toBeNull();
      expect(radio?.closest("label")?.textContent?.trim()).not.toBe("");
    }

    for (const value of ["hiragana", "katakana"]) {
      const radio = doc.querySelector<HTMLInputElement>(
        `input[name="readingScript"][value="${value}"]`,
      );
      expect(radio).not.toBeNull();
      expect(radio?.closest("label")?.textContent?.trim()).not.toBe("");
    }
    expect(
      [...doc.querySelectorAll("legend")].some((legend) =>
        legend.textContent?.includes("Reading script"),
      ),
    ).toBe(true);

    expect(doc.querySelector('label[for="light-color"]')?.textContent).toContain("Light");
    expect(doc.querySelector('label[for="dark-color"]')?.textContent).toContain("Dark");
    expect(doc.querySelector<HTMLInputElement>("#light-color")?.type).toBe("color");
    expect(doc.querySelector<HTMLInputElement>("#dark-color")?.type).toBe("color");
    const hoverOnly = doc.querySelector<HTMLInputElement>("#hover-only");
    expect(hoverOnly?.type).toBe("checkbox");
    expect(hoverOnly?.closest("label")?.textContent?.trim()).not.toBe("");
    const showIndividualKanji = doc.querySelector<HTMLInputElement>("#show-individual-kanji");
    expect(showIndividualKanji?.type).toBe("checkbox");
    expect(showIndividualKanji?.closest("label")?.textContent?.trim()).not.toBe("");
    expect(
      [...doc.querySelectorAll("legend")].some((legend) =>
        legend.textContent?.includes("Reading visibility"),
      ),
    ).toBe(true);
    expect(
      [...doc.querySelectorAll("legend")].some((legend) =>
        legend.textContent?.includes("Dictionary tooltip"),
      ),
    ).toBe(true);
  });

  it("initializes defaults and saves changes to browser.storage.local", async () => {
    const doc = parseOptionsPage();
    const store = createAppearanceStore(fakeBrowser.storage.local);

    await initAppearanceForm(doc, store);

    expect(doc.querySelector<HTMLInputElement>('input[value="auto"]')?.checked).toBe(true);
    expect(
      doc.querySelector<HTMLInputElement>('input[name="readingScript"][value="hiragana"]')?.checked,
    ).toBe(true);
    expect(doc.querySelector<HTMLInputElement>("#light-color")?.value).toBe("#0066cc");
    expect(doc.querySelector<HTMLInputElement>("#dark-color")?.value).toBe("#8ab4f8");
    expect(doc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(doc.querySelector<HTMLInputElement>("#show-individual-kanji")?.checked).toBe(true);

    const dark = doc.querySelector<HTMLInputElement>('input[value="dark"]');
    if (!dark) throw new Error("missing dark radio");
    dark.checked = true;
    dark.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    const lightColor = doc.querySelector<HTMLInputElement>("#light-color");
    const darkColor = doc.querySelector<HTMLInputElement>("#dark-color");
    if (!lightColor || !darkColor) throw new Error("missing color input");
    lightColor.value = "#112233";
    lightColor.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    darkColor.value = "#aabbcc";
    darkColor.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const katakana = doc.querySelector<HTMLInputElement>(
      'input[name="readingScript"][value="katakana"]',
    );
    if (!katakana) throw new Error("missing katakana radio");
    katakana.checked = true;
    katakana.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const hoverOnly = doc.querySelector<HTMLInputElement>("#hover-only");
    if (!hoverOnly) throw new Error("missing hover-only checkbox");
    hoverOnly.checked = false;
    hoverOnly.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const showIndividualKanji = doc.querySelector<HTMLInputElement>("#show-individual-kanji");
    if (!showIndividualKanji) throw new Error("missing show-individual-kanji checkbox");
    showIndividualKanji.checked = false;
    showIndividualKanji.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect((await fakeBrowser.storage.local.get(APPEARANCE_KEY))[APPEARANCE_KEY]).toEqual({
      theme: "dark",
      lightColor: "#112233",
      darkColor: "#aabbcc",
      readingScript: "katakana",
      hoverOnly: false,
      showIndividualKanji: false,
      version: APPEARANCE_VERSION,
    });
    expect(doc.getElementById("status")?.textContent).toBe("Saved.");
  });

  it("initializes stored values and falls back for invalid values", async () => {
    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: {
        theme: "light",
        lightColor: "#123456",
        darkColor: "#abcdef",
        readingScript: "katakana",
        hoverOnly: true,
        showIndividualKanji: false,
      },
    });
    const storedDoc = parseOptionsPage();
    await initAppearanceForm(storedDoc, createAppearanceStore(fakeBrowser.storage.local));

    expect(storedDoc.querySelector<HTMLInputElement>('input[value="light"]')?.checked).toBe(true);
    expect(
      storedDoc.querySelector<HTMLInputElement>(
        'input[name="readingScript"][value="katakana"]',
      )?.checked,
    ).toBe(true);
    expect(storedDoc.querySelector<HTMLInputElement>("#light-color")?.value).toBe("#123456");
    expect(storedDoc.querySelector<HTMLInputElement>("#dark-color")?.value).toBe("#abcdef");
    expect(storedDoc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(storedDoc.querySelector<HTMLInputElement>("#show-individual-kanji")?.checked).toBe(false);

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: {
        theme: "nope",
        lightColor: "bad",
        darkColor: 7,
        readingScript: "romaji",
        hoverOnly: "yes",
        showIndividualKanji: "no",
      },
    });
    const invalidDoc = parseOptionsPage();
    await initAppearanceForm(invalidDoc, createAppearanceStore(fakeBrowser.storage.local));

    expect(invalidDoc.querySelector<HTMLInputElement>('input[value="auto"]')?.checked).toBe(true);
    expect(
      invalidDoc.querySelector<HTMLInputElement>(
        'input[name="readingScript"][value="hiragana"]',
      )?.checked,
    ).toBe(true);
    expect(invalidDoc.querySelector<HTMLInputElement>("#light-color")?.value).toBe("#0066cc");
    expect(invalidDoc.querySelector<HTMLInputElement>("#dark-color")?.value).toBe("#8ab4f8");
    expect(invalidDoc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(invalidDoc.querySelector<HTMLInputElement>("#show-individual-kanji")?.checked).toBe(true);
  });

  it("reflects saved settings again on a fresh options page load", async () => {
    const firstDoc = parseOptionsPage();
    await initAppearanceForm(firstDoc, createAppearanceStore(fakeBrowser.storage.local));
    const dark = firstDoc.querySelector<HTMLInputElement>('input[value="dark"]');
    if (!dark) throw new Error("missing dark radio");
    dark.checked = true;
    dark.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const katakana = firstDoc.querySelector<HTMLInputElement>(
      'input[name="readingScript"][value="katakana"]',
    );
    if (!katakana) throw new Error("missing katakana radio");
    katakana.checked = true;
    katakana.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const hoverOnly = firstDoc.querySelector<HTMLInputElement>("#hover-only");
    if (!hoverOnly) throw new Error("missing hover-only checkbox");
    hoverOnly.checked = true;
    hoverOnly.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const showIndividualKanji = firstDoc.querySelector<HTMLInputElement>("#show-individual-kanji");
    if (!showIndividualKanji) throw new Error("missing show-individual-kanji checkbox");
    showIndividualKanji.checked = false;
    showIndividualKanji.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    const reloadedDoc = parseOptionsPage();
    await initAppearanceForm(reloadedDoc, createAppearanceStore(fakeBrowser.storage.local));

    expect(reloadedDoc.querySelector<HTMLInputElement>('input[value="dark"]')?.checked).toBe(true);
    expect(
      reloadedDoc.querySelector<HTMLInputElement>(
        'input[name="readingScript"][value="katakana"]',
      )?.checked,
    ).toBe(true);
    expect(reloadedDoc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(reloadedDoc.querySelector<HTMLInputElement>("#show-individual-kanji")?.checked).toBe(false);
  });
});
