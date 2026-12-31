import {
  DEFAULT_APPEARANCE,
  isReadingScript,
  isValidThemeColor,
  toColorInputValue,
  type AppearanceSettings,
  type ReadingScript,
} from "../core/appearance";
import {
  hasSiteAppearanceOverrides,
  resolveSiteAppearance,
  type SiteAppearanceOverrides,
} from "../core/site-appearance";
import type { AppearanceStore } from "./appearance-store";
import { readAppearanceForm } from "./appearance-form";
import type { SiteAppearanceStore } from "./site-appearance-store";

function queryElement<T extends Element>(doc: Document, selector: string): T {
  const element = doc.querySelector<T>(selector);
  if (!element) throw new Error(`missing site appearance control: ${selector}`);
  return element;
}

function readColor(doc: Document, selector: string, fallback: string): string {
  const input = doc.querySelector<HTMLInputElement>(selector);
  return input && isValidThemeColor(input.value) ? input.value : fallback;
}

function readReadingScript(doc: Document, fallback: ReadingScript): ReadingScript {
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="siteReadingScript"]')) {
    if (input.checked && isReadingScript(input.value)) return input.value;
  }
  return fallback;
}

function readCheckbox(doc: Document, selector: string, fallback: boolean): boolean {
  const input = doc.querySelector<HTMLInputElement>(selector);
  return input ? input.checked : fallback;
}

function updateColorValues(doc: Document, settings: AppearanceSettings): void {
  const lightOutput = doc.getElementById("site-light-color-value");
  const darkOutput = doc.getElementById("site-dark-color-value");
  if (lightOutput) lightOutput.textContent = toColorInputValue(settings.lightColor);
  if (darkOutput) darkOutput.textContent = toColorInputValue(settings.darkColor);
}

function setProfileControlsDisabled(doc: Document, disabled: boolean): void {
  for (const input of doc.querySelectorAll<HTMLInputElement>(
    "#site-appearance-form input:not(#site-profile-enabled)",
  )) {
    input.disabled = disabled;
  }
}

function fillSiteAppearanceForm(
  doc: Document,
  settings: AppearanceSettings,
  enabled: boolean,
): void {
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="siteReadingScript"]')) {
    input.checked = input.value === settings.readingScript;
  }
  const lightColor = doc.querySelector<HTMLInputElement>("#site-light-color");
  if (lightColor) lightColor.value = toColorInputValue(settings.lightColor);
  const darkColor = doc.querySelector<HTMLInputElement>("#site-dark-color");
  if (darkColor) darkColor.value = toColorInputValue(settings.darkColor);
  const hoverOnly = doc.querySelector<HTMLInputElement>("#site-hover-only");
  if (hoverOnly) hoverOnly.checked = settings.hoverOnly;
  const profileEnabled = doc.querySelector<HTMLInputElement>("#site-profile-enabled");
  if (profileEnabled) profileEnabled.checked = enabled;
  updateColorValues(doc, settings);
  setProfileControlsDisabled(doc, !enabled);
}

function setSiteStatus(doc: Document, text: string, state: "pending" | "success" | "error"): void {
  const status = doc.getElementById("site-status");
  if (!status) return;
  status.textContent = text;
  status.dataset.state = state;
  status.setAttribute("role", state === "error" ? "alert" : "status");
  status.setAttribute("aria-live", state === "error" ? "assertive" : "polite");
}

export function readSiteAppearanceForm(
  doc: Document,
  base: AppearanceSettings = DEFAULT_APPEARANCE,
): SiteAppearanceOverrides {
  return {
    lightColor: readColor(doc, "#site-light-color", base.lightColor),
    darkColor: readColor(doc, "#site-dark-color", base.darkColor),
    readingScript: readReadingScript(doc, base.readingScript),
    hoverOnly: readCheckbox(doc, "#site-hover-only", base.hoverOnly),
  };
}

export async function initSiteAppearanceForm(
  doc: Document,
  siteStore: SiteAppearanceStore,
  appearanceStore: AppearanceStore,
  hostname: string,
): Promise<SiteAppearanceOverrides> {
  const section = queryElement<HTMLElement>(doc, "#site-appearance-section");
  section.hidden = false;
  const host = doc.getElementById("site-appearance-host");
  if (host) host.textContent = hostname;

  const form = queryElement<HTMLFormElement>(doc, "#site-appearance-form");
  const profileEnabled = queryElement<HTMLInputElement>(doc, "#site-profile-enabled");
  const retryButton = queryElement<HTMLButtonElement>(doc, "#site-retry-load");
  const loadError = queryElement<HTMLElement>(doc, "#site-load-error");

  let globalAppearance: AppearanceSettings = { ...DEFAULT_APPEARANCE };
  let current: SiteAppearanceOverrides = {};
  let ready = false;
  let saveGeneration = 0;

  const latestGlobal = (): AppearanceSettings => readAppearanceForm(doc, globalAppearance);

  const save = (next: SiteAppearanceOverrides, successMessage: string): void => {
    const request = ++saveGeneration;
    setSiteStatus(doc, "Saving…", "pending");
    void siteStore.save(hostname, next).then(
      (saved) => {
        current = saved;
        if (request !== saveGeneration) return;
        const base = latestGlobal();
        const enabled = hasSiteAppearanceOverrides(saved);
        fillSiteAppearanceForm(doc, resolveSiteAppearance(base, saved), enabled);
        setSiteStatus(doc, successMessage, "success");
      },
      (err: unknown) => {
        if (request !== saveGeneration) return;
        const base = latestGlobal();
        const enabled = hasSiteAppearanceOverrides(current);
        fillSiteAppearanceForm(doc, resolveSiteAppearance(base, current), enabled);
        setSiteStatus(
          doc,
          "Could not save this site's settings. Previous settings restored.",
          "error",
        );
        console.warn("[ygana]", err);
      },
    );
  };

  form.addEventListener("input", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    const outputId =
      target.id === "site-light-color"
        ? "site-light-color-value"
        : target.id === "site-dark-color"
          ? "site-dark-color-value"
          : null;
    if (!outputId) return;
    const output = doc.getElementById(outputId);
    if (output) output.textContent = target.value;
  });

  form.addEventListener("change", (event) => {
    if (!ready) return;
    if (!profileEnabled.checked) {
      save({}, "Using global appearance on this site.");
      return;
    }
    const base = latestGlobal();
    if (event.target === profileEnabled) {
      fillSiteAppearanceForm(doc, base, true);
    }
    save(readSiteAppearanceForm(doc, base), "Site appearance saved.");
  });

  const load = async (): Promise<void> => {
    profileEnabled.disabled = true;
    setProfileControlsDisabled(doc, true);
    retryButton.disabled = true;
    loadError.hidden = true;
    try {
      const [loadedGlobal, loadedSite] = await Promise.all([
        appearanceStore.get(),
        siteStore.get(hostname),
      ]);
      globalAppearance = loadedGlobal;
      current = loadedSite;
      fillSiteAppearanceForm(
        doc,
        resolveSiteAppearance(globalAppearance, current),
        hasSiteAppearanceOverrides(current),
      );
    } catch (err: unknown) {
      current = {};
      fillSiteAppearanceForm(doc, { ...DEFAULT_APPEARANCE }, false);
      loadError.hidden = false;
      console.warn("[ygana]", err);
    } finally {
      ready = true;
      profileEnabled.disabled = false;
      retryButton.disabled = false;
      setProfileControlsDisabled(doc, !profileEnabled.checked);
    }
  };

  retryButton.addEventListener("click", () => {
    void load();
  });

  fillSiteAppearanceForm(doc, { ...DEFAULT_APPEARANCE }, false);
  setSiteStatus(doc, "", "success");
  await load();
  return current;
}
