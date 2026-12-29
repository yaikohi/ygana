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
  toggle(hostname: string): Promise<boolean>;
}

export function createSiteStore(storage: StorageArea): SiteStore {
  let queue: Promise<unknown> = Promise.resolve();

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  async function read(): Promise<Record<string, boolean>> {
    const stored = await storage.get(SITE_OVERRIDES_KEY);
    return parseSiteOverrides(stored[SITE_OVERRIDES_KEY]);
  }

  async function write(hostname: string, enabled: boolean): Promise<void> {
    const overrides = await read();
    await storage.set({
      [SITE_OVERRIDES_KEY]: withSiteEnabled(overrides, hostname, enabled),
    });
  }

  return {
    isEnabled(hostname) {
      return enqueue(async () => isSiteEnabled(await read(), hostname));
    },
    setEnabled(hostname, enabled) {
      return enqueue(() => write(hostname, enabled));
    },
    toggle(hostname) {
      return enqueue(async () => {
        const enabled = !isSiteEnabled(await read(), hostname);
        await write(hostname, enabled);
        return enabled;
      });
    },
  };
}
