import {
  SITE_APPEARANCES_KEY,
  parseSiteAppearances,
  siteAppearanceFor,
  withSiteAppearance,
  type SiteAppearanceOverrides,
  type SiteAppearances,
} from "../core/site-appearance";
import type { StorageArea } from "./site-store";

export interface SiteAppearanceStore {
  get(hostname: string): Promise<SiteAppearanceOverrides>;
  save(hostname: string, overrides: SiteAppearanceOverrides): Promise<SiteAppearanceOverrides>;
}

export function createSiteAppearanceStore(storage: StorageArea): SiteAppearanceStore {
  let queue: Promise<unknown> = Promise.resolve();

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  async function read(): Promise<SiteAppearances> {
    const stored = await storage.get(SITE_APPEARANCES_KEY);
    return parseSiteAppearances(stored[SITE_APPEARANCES_KEY]);
  }

  return {
    get(hostname) {
      return enqueue(async () => siteAppearanceFor(await read(), hostname));
    },
    save(hostname, overrides) {
      return enqueue(async () => {
        const appearances = await read();
        const next = withSiteAppearance(appearances, hostname, overrides);
        await storage.set({ [SITE_APPEARANCES_KEY]: next });
        return siteAppearanceFor(next, hostname);
      });
    },
  };
}
