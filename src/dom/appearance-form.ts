import {
  DEFAULT_APPEARANCE,
  isReadingScript,
  isThemePreference,
  isValidThemeColor,
  resolveFuriganaBackground,
  resolveFuriganaColor,
  toColorInputValue,
  type AppearanceSettings,
  type ReadingScript,
  type ThemePreference,
} from "../core/appearance";
import { toHiragana, toKatakana } from "../core/kanji";
import type { AppearanceStore } from "./appearance-store";

const PREVIEW_READING = "じょうほう";

function queryElement<T extends Element>(doc: Document, selector: string): T {
  const element = doc.querySelector<T>(selector);
  if (!element) throw new Error(`missing options control: ${selector}`);
  return element;
}

function readTheme(doc: Document): ThemePreference {
  const checked = doc.querySelector<HTMLInputElement>('input[name="theme"]:checked');
  return isThemePreference(checked?.value) ? checked.value : DEFAULT_APPEARANCE.theme;
}

function readReadingScript(doc: Document): ReadingScript {
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="readingScript"]')) {
    if (input.checked && isReadingScript(input.value)) return input.value;
  }
  return DEFAULT_APPEARANCE.readingScript;
}

function readColor(doc: Document, selector: string, fallback: string): string {
  const input = doc.querySelector<HTMLInputElement>(selector);
  return input && isValidThemeColor(input.value) ? input.value : fallback;
}

function prefersDarkMode(doc: Document): boolean {
  const view = doc.defaultView;
  if (!view || typeof view.matchMedia !== "function") return false;
  return view.matchMedia("(prefers-color-scheme: dark)").matches;
}

function usesDarkTheme(doc: Document, settings: AppearanceSettings): boolean {
  return settings.theme === "dark" || (settings.theme === "auto" && prefersDarkMode(doc));
}

function updateColorValues(doc: Document, settings: AppearanceSettings): void {
  const lightOutput = doc.getElementById("light-color-value");
  const darkOutput = doc.getElementById("dark-color-value");
  if (lightOutput) lightOutput.textContent = toColorInputValue(settings.lightColor);
  if (darkOutput) darkOutput.textContent = toColorInputValue(settings.darkColor);
}

function updatePreview(doc: Document, settings: AppearanceSettings): void {
  const preview = doc.getElementById("preview");
  const reading = doc.getElementById("preview-reading");
  if (!preview || !reading) return;
  const prefersDark = prefersDarkMode(doc);
  preview.dataset.theme = usesDarkTheme(doc, settings) ? "dark" : "light";
  reading.textContent =
    settings.readingScript === "katakana" ? toKatakana(PREVIEW_READING) : toHiragana(PREVIEW_READING);
  reading.style.color = resolveFuriganaColor(settings, prefersDark);
  reading.style.backgroundColor = resolveFuriganaBackground(settings, prefersDark);
}

function updateOptionsTheme(doc: Document, settings: AppearanceSettings): void {
  doc.documentElement.dataset.theme = usesDarkTheme(doc, settings) ? "dark" : "light";
}

function updateDisplay(doc: Document, settings: AppearanceSettings): void {
  updateColorValues(doc, settings);
  updatePreview(doc, settings);
  updateOptionsTheme(doc, settings);
}

function setStatus(doc: Document, text: string, state: "pending" | "success" | "error"): void {
  const status = doc.getElementById("status");
  if (!status) return;
  status.textContent = "";
  status.dataset.state = state;
  if (state === "error") {
    status.setAttribute("role", "alert");
    status.setAttribute("aria-live", "assertive");
  } else {
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
  }
  if (text) status.textContent = text;
}

function setFormDisabled(doc: Document, disabled: boolean): void {
  const form = queryElement<HTMLFormElement>(doc, "#appearance-form");
  for (const control of form.querySelectorAll<HTMLInputElement | HTMLButtonElement>(
    "input, button",
  )) {
    control.disabled = disabled;
  }
}

export function readAppearanceForm(doc: Document): AppearanceSettings {
  return {
    theme: readTheme(doc),
    lightColor: readColor(doc, "#light-color", DEFAULT_APPEARANCE.lightColor),
    darkColor: readColor(doc, "#dark-color", DEFAULT_APPEARANCE.darkColor),
    readingScript: readReadingScript(doc),
    hoverOnly: queryElement<HTMLInputElement>(doc, "#hover-only").checked,
    showIndividualKanji: queryElement<HTMLInputElement>(doc, "#show-individual-kanji").checked,
  };
}

export function fillAppearanceForm(doc: Document, settings: AppearanceSettings): void {
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="theme"]')) {
    input.checked = input.value === settings.theme;
  }
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="readingScript"]')) {
    input.checked = input.value === settings.readingScript;
  }
  queryElement<HTMLInputElement>(doc, "#light-color").value = toColorInputValue(
    settings.lightColor,
  );
  queryElement<HTMLInputElement>(doc, "#dark-color").value = toColorInputValue(
    settings.darkColor,
  );
  queryElement<HTMLInputElement>(doc, "#hover-only").checked = settings.hoverOnly;
  queryElement<HTMLInputElement>(doc, "#show-individual-kanji").checked =
    settings.showIndividualKanji;
  updateDisplay(doc, settings);
}

export async function initAppearanceForm(
  doc: Document,
  store: AppearanceStore,
): Promise<AppearanceSettings> {
  const form = queryElement<HTMLFormElement>(doc, "#appearance-form");
  const resetButton = queryElement<HTMLButtonElement>(doc, "#reset-defaults");
  const retryButton = queryElement<HTMLButtonElement>(doc, "#retry-load");
  const loadError = queryElement<HTMLElement>(doc, "#load-error");

  let lastSaved: AppearanceSettings = { ...DEFAULT_APPEARANCE };
  let ready = false;
  let saveGeneration = 0;

  const refreshDisplay = (): void => {
    updateDisplay(doc, readAppearanceForm(doc));
  };

  const save = (next: AppearanceSettings, successMessage: string): void => {
    const request = ++saveGeneration;
    setStatus(doc, "Saving…", "pending");
    void store.save(next).then(
      (saved) => {
        if (request !== saveGeneration) return;
        lastSaved = saved;
        fillAppearanceForm(doc, saved);
        setStatus(doc, successMessage, "success");
      },
      (err: unknown) => {
        if (request !== saveGeneration) return;
        fillAppearanceForm(doc, lastSaved);
        setStatus(doc, "Could not save settings. Previous settings restored.", "error");
        console.warn("[ygana]", err);
      },
    );
  };

  form.addEventListener("input", () => {
    if (ready) refreshDisplay();
  });

  form.addEventListener("change", () => {
    if (!ready) return;
    refreshDisplay();
    save(readAppearanceForm(doc), "Saved.");
  });

  resetButton.addEventListener("click", () => {
    if (!ready) return;
    const defaults = { ...DEFAULT_APPEARANCE };
    fillAppearanceForm(doc, defaults);
    save(defaults, "Defaults restored.");
  });

  const load = async (): Promise<void> => {
    setFormDisabled(doc, true);
    retryButton.disabled = true;
    loadError.hidden = true;
    try {
      const loaded = await store.get();
      lastSaved = loaded;
      fillAppearanceForm(doc, loaded);
    } catch (err: unknown) {
      lastSaved = { ...DEFAULT_APPEARANCE };
      fillAppearanceForm(doc, lastSaved);
      loadError.hidden = false;
      console.warn("[ygana]", err);
    } finally {
      ready = true;
      setFormDisabled(doc, false);
      retryButton.disabled = false;
    }
  };

  retryButton.addEventListener("click", () => {
    void load();
  });

  fillAppearanceForm(doc, lastSaved);
  setStatus(doc, "", "success");

  const media = doc.defaultView?.matchMedia?.("(prefers-color-scheme: dark)");
  if (media && typeof media.addEventListener === "function") {
    media.addEventListener("change", () => {
      if (ready) refreshDisplay();
    });
  }

  await load();
  return lastSaved;
}
