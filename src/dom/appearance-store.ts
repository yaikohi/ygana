import {
  APPEARANCE_KEY,
  APPEARANCE_VERSION,
  parseAppearance,
  type AppearanceSettings,
} from "../core/appearance";
import type { StorageArea } from "./site-store";

export interface AppearanceStore {
  get(): Promise<AppearanceSettings>;
  save(settings: AppearanceSettings): Promise<AppearanceSettings>;
}

export function createAppearanceStore(storage: StorageArea): AppearanceStore {
  let queue: Promise<unknown> = Promise.resolve();

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  return {
    get() {
      return enqueue(async () => {
        const stored = await storage.get(APPEARANCE_KEY);
        return parseAppearance(stored[APPEARANCE_KEY]);
      });
    },
    save(settings) {
      return enqueue(async () => {
        const parsed = parseAppearance({ ...settings, version: APPEARANCE_VERSION });
        await storage.set({
          [APPEARANCE_KEY]: { ...parsed, version: APPEARANCE_VERSION },
        });
        return parsed;
      });
    },
  };
}
