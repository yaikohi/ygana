export const SITE_OVERRIDES_KEY = "siteOverrides";
export const SITE_STATE_MESSAGE = "ygana:site-state";
export const SITE_SET_MESSAGE = "ygana:set-site";

export type SiteOverrides = Record<string, boolean>;

export interface SiteStateMessage {
  type: typeof SITE_STATE_MESSAGE;
  hostname: string;
  enabled: boolean;
}

export interface SiteSetMessage {
  type: typeof SITE_SET_MESSAGE;
  hostname: string;
  enabled: boolean;
}

export function parseSiteOverrides(value: unknown): SiteOverrides {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const overrides: SiteOverrides = {};
  for (const [hostname, enabled] of Object.entries(value)) {
    if (typeof enabled === "boolean") overrides[hostname] = enabled;
  }
  return overrides;
}

export function isSiteEnabled(overrides: SiteOverrides, hostname: string): boolean {
  return overrides[hostname] ?? true;
}

export function withSiteEnabled(
  overrides: SiteOverrides,
  hostname: string,
  enabled: boolean,
): SiteOverrides {
  return { ...overrides, [hostname]: enabled };
}

export function hostnameFromUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.hostname || null;
  } catch {
    return null;
  }
}

export function badgeTextFor(enabled: boolean): "ON" | "OFF" {
  return enabled ? "ON" : "OFF";
}

export function actionTitleFor(hostname: string, enabled: boolean): string {
  return enabled ? `Ygana is ON for ${hostname}` : `Ygana is OFF for ${hostname}`;
}

export function isSiteStateMessage(value: unknown): value is SiteStateMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Partial<SiteStateMessage>;
  return (
    message.type === SITE_STATE_MESSAGE &&
    typeof message.hostname === "string" &&
    typeof message.enabled === "boolean"
  );
}

export function isSiteSetMessage(value: unknown): value is SiteSetMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Partial<SiteSetMessage>;
  return (
    message.type === SITE_SET_MESSAGE &&
    typeof message.hostname === "string" &&
    typeof message.enabled === "boolean"
  );
}
