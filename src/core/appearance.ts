export const APPEARANCE_KEY = "appearance";
export const APPEARANCE_VERSION = 2;

export type ThemePreference = "auto" | "light" | "dark";
export type ReadingScript = "hiragana" | "katakana";

export interface AppearanceSettings {
  theme: ThemePreference;
  lightColor: string;
  darkColor: string;
  readingScript: ReadingScript;
  hoverOnly: boolean;
  showIndividualKanji: boolean;
}

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: "auto",
  lightColor: "#06c",
  darkColor: "#8ab4f8",
  readingScript: "hiragana",
  hoverOnly: true,
  showIndividualKanji: true,
};

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "auto" || value === "light" || value === "dark";
}

export function isValidThemeColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR.test(value);
}

export function isReadingScript(value: unknown): value is ReadingScript {
  return value === "hiragana" || value === "katakana";
}

export function isHoverOnly(value: unknown): value is boolean {
  return typeof value === "boolean";
}

export function isShowIndividualKanji(value: unknown): value is boolean {
  return typeof value === "boolean";
}

export function parseAppearance(value: unknown): AppearanceSettings {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ...DEFAULT_APPEARANCE };
  }
  const stored = value as Record<string, unknown>;
  const versioned =
    typeof stored.version === "number" && stored.version >= APPEARANCE_VERSION;
  return {
    theme: isThemePreference(stored.theme) ? stored.theme : DEFAULT_APPEARANCE.theme,
    lightColor: isValidThemeColor(stored.lightColor)
      ? stored.lightColor
      : DEFAULT_APPEARANCE.lightColor,
    darkColor: isValidThemeColor(stored.darkColor)
      ? stored.darkColor
      : DEFAULT_APPEARANCE.darkColor,
    readingScript: isReadingScript(stored.readingScript)
      ? stored.readingScript
      : DEFAULT_APPEARANCE.readingScript,
    hoverOnly:
      versioned && isHoverOnly(stored.hoverOnly)
        ? stored.hoverOnly
        : DEFAULT_APPEARANCE.hoverOnly,
    showIndividualKanji: isShowIndividualKanji(stored.showIndividualKanji)
      ? stored.showIndividualKanji
      : DEFAULT_APPEARANCE.showIndividualKanji,
  };
}

function usesDarkTheme(appearance: AppearanceSettings, prefersDark: boolean): boolean {
  return appearance.theme === "dark" || (appearance.theme === "auto" && prefersDark);
}

export function resolveFuriganaColor(appearance: AppearanceSettings, prefersDark: boolean): string {
  return usesDarkTheme(appearance, prefersDark)
    ? appearance.darkColor
    : appearance.lightColor;
}

export function resolveFuriganaBackground(
  appearance: AppearanceSettings,
  prefersDark: boolean,
): string {
  return usesDarkTheme(appearance, prefersDark) ? "#000" : "#fff";
}

export function toColorInputValue(color: string): string {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(color)) {
    const [r, g, b] = color.slice(1).split("");
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return toColorInputValue(DEFAULT_APPEARANCE.lightColor);
}
