import {
  isHoverOnly,
  isReadingScript,
  isValidThemeColor,
  type AppearanceSettings,
  type ReadingScript,
} from "./appearance";

export const SITE_APPEARANCES_KEY = "siteAppearances";

export interface SiteAppearanceOverrides {
  lightColor?: string;
  darkColor?: string;
  readingScript?: ReadingScript;
  hoverOnly?: boolean;
}

export type SiteAppearances = Record<string, SiteAppearanceOverrides>;

function parseSiteAppearanceOverrides(value: unknown): SiteAppearanceOverrides {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const stored = value as Record<string, unknown>;
  const overrides: SiteAppearanceOverrides = {};
  if (isValidThemeColor(stored.lightColor)) overrides.lightColor = stored.lightColor;
  if (isValidThemeColor(stored.darkColor)) overrides.darkColor = stored.darkColor;
  if (isReadingScript(stored.readingScript)) overrides.readingScript = stored.readingScript;
  if (isHoverOnly(stored.hoverOnly)) overrides.hoverOnly = stored.hoverOnly;
  return overrides;
}

export function hasSiteAppearanceOverrides(overrides: SiteAppearanceOverrides): boolean {
  return Object.keys(overrides).length > 0;
}

export function parseSiteAppearances(value: unknown): SiteAppearances {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const appearances: SiteAppearances = {};
  for (const [hostname, raw] of Object.entries(value)) {
    if (!hostname) continue;
    const overrides = parseSiteAppearanceOverrides(raw);
    if (hasSiteAppearanceOverrides(overrides)) appearances[hostname] = overrides;
  }
  return appearances;
}

export function siteAppearanceFor(
  appearances: SiteAppearances,
  hostname: string,
): SiteAppearanceOverrides {
  return appearances[hostname] ?? {};
}

export function siteProfileFromAppearance(appearance: AppearanceSettings): SiteAppearanceOverrides {
  return {
    lightColor: appearance.lightColor,
    darkColor: appearance.darkColor,
    readingScript: appearance.readingScript,
    hoverOnly: appearance.hoverOnly,
  };
}

export function resolveSiteAppearance(
  globalAppearance: AppearanceSettings,
  overrides: SiteAppearanceOverrides,
): AppearanceSettings {
  return {
    ...globalAppearance,
    ...(overrides.lightColor !== undefined ? { lightColor: overrides.lightColor } : {}),
    ...(overrides.darkColor !== undefined ? { darkColor: overrides.darkColor } : {}),
    ...(overrides.readingScript !== undefined ? { readingScript: overrides.readingScript } : {}),
    ...(overrides.hoverOnly !== undefined ? { hoverOnly: overrides.hoverOnly } : {}),
  };
}

export function withSiteAppearance(
  appearances: SiteAppearances,
  hostname: string,
  overrides: SiteAppearanceOverrides,
): SiteAppearances {
  const parsed = parseSiteAppearanceOverrides(overrides);
  const next = { ...appearances };
  if (hasSiteAppearanceOverrides(parsed)) {
    next[hostname] = parsed;
  } else {
    delete next[hostname];
  }
  return next;
}
