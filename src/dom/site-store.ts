import {
  SITE_OVERRIDES_KEY,
  isSiteEnabled,
  parseSiteOverrides,
  withSiteEnabled,
} from "../core/site-state";

export interface StorageArea {
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

export interface SiteStore {
  isEnabled(hostname: string): Promise<boolean>;
  setEnabled(hostname: string, enabled: boolean): Promise<void>;
}

export function createSiteStore(storage: StorageArea): SiteStore {
  async function read(): Promise<Record<string, boolean>> {
    const stored = await storage.get(SITE_OVERRIDES_KEY);
    return parseSiteOverrides(stored[SITE_OVERRIDES_KEY]);
  }

  return {
    async isEnabled(hostname) {
      return isSiteEnabled(await read(), hostname);
    },
    async setEnabled(hostname, enabled) {
      const overrides = await read();
      await storage.set({
        [SITE_OVERRIDES_KEY]: withSiteEnabled(overrides, hostname, enabled),
      });
    },
  };
}
