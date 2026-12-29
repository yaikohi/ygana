import {
  DEFAULT_APPEARANCE,
  isThemePreference,
  toColorInputValue,
  type AppearanceSettings,
  type ThemePreference,
} from "../core/appearance";
import type { AppearanceStore } from "./appearance-store";

function queryElement<T extends Element>(doc: Document, selector: string): T {
  const element = doc.querySelector<T>(selector);
  if (!element) throw new Error(`missing options control: ${selector}`);
  return element;
}

function readTheme(doc: Document): ThemePreference {
  const checked = doc.querySelector<HTMLInputElement>('input[name="theme"]:checked');
  return isThemePreference(checked?.value) ? checked.value : DEFAULT_APPEARANCE.theme;
}

function readColor(doc: Document, selector: string): string {
  const input = queryElement<HTMLInputElement>(doc, selector);
  return input.value || DEFAULT_APPEARANCE.lightColor;
}

export function readAppearanceForm(doc: Document): AppearanceSettings {
  return {
    theme: readTheme(doc),
    lightColor: readColor(doc, "#light-color"),
    darkColor: readColor(doc, "#dark-color"),
  };
}

export function fillAppearanceForm(doc: Document, settings: AppearanceSettings): void {
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="theme"]')) {
    input.checked = input.value === settings.theme;
  }
  queryElement<HTMLInputElement>(doc, "#light-color").value = toColorInputValue(
    settings.lightColor,
  );
  queryElement<HTMLInputElement>(doc, "#dark-color").value = toColorInputValue(
    settings.darkColor,
  );
}

export async function initAppearanceForm(
  doc: Document,
  store: AppearanceStore,
): Promise<AppearanceSettings> {
  const initial = await store.get();
  fillAppearanceForm(doc, initial);

  const form = queryElement<HTMLFormElement>(doc, "#appearance-form");
  const status = doc.getElementById("status");

  form.addEventListener("change", () => {
    const next = readAppearanceForm(doc);
    void store.save(next).then(
      (saved) => {
        if (status) status.textContent = "Saved.";
        fillAppearanceForm(doc, saved);
      },
      (err: unknown) => {
        if (status) status.textContent = "Could not save settings.";
        console.warn("[ygana]", err);
      },
    );
  });

  return initial;
}
