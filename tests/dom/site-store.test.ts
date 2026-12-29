import { describe, expect, it } from "vitest";
import { SITE_OVERRIDES_KEY } from "../../src/core/site-state";
import { createSiteStore, type StorageArea } from "../../src/dom/site-store";

function memoryStorage(initial: Record<string, unknown> = {}) {
  const data: Record<string, unknown> = { ...initial };
  const storage: StorageArea = {
    async get(key) {
      return { [key]: data[key] };
    },
    async set(items) {
      Object.assign(data, items);
    },
  };
  return { storage, data };
}

describe("site store", () => {
  it("defaults to enabled without writing storage", async () => {
    const { storage, data } = memoryStorage();
    const store = createSiteStore(storage);

    expect(await store.isEnabled("github.com")).toBe(true);
    expect(data).toEqual({});
  });

  it("persists a disabled override for one exact hostname", async () => {
    const { storage, data } = memoryStorage();
    const store = createSiteStore(storage);

    await store.setEnabled("github.com", false);

    expect(data[SITE_OVERRIDES_KEY]).toEqual({ "github.com": false });
    expect(await store.isEnabled("github.com")).toBe(false);
    expect(await store.isEnabled("gist.github.com")).toBe(true);
    expect(await createSiteStore(storage).isEnabled("github.com")).toBe(false);
  });

  it("persists enabling a hostname again", async () => {
    const { storage, data } = memoryStorage({
      [SITE_OVERRIDES_KEY]: { "github.com": false, "gist.github.com": false },
    });
    const store = createSiteStore(storage);

    await store.setEnabled("github.com", true);

    expect(data[SITE_OVERRIDES_KEY]).toEqual({ "github.com": true, "gist.github.com": false });
    expect(await store.isEnabled("github.com")).toBe(true);
    expect(await store.isEnabled("gist.github.com")).toBe(false);
  });

  it("reads false overrides persisted from an earlier session", async () => {
    const { storage } = memoryStorage({ [SITE_OVERRIDES_KEY]: { localhost: false } });
    const store = createSiteStore(storage);

    expect(await store.isEnabled("localhost")).toBe(false);
    expect(await store.isEnabled("127.0.0.1")).toBe(true);
  });

  it("falls back to enabled for malformed stored data", async () => {
    const { storage } = memoryStorage({ [SITE_OVERRIDES_KEY]: "bad" });
    const store = createSiteStore(storage);

    expect(await store.isEnabled("github.com")).toBe(true);
  });

  it("serializes concurrent updates so different hostnames are not lost", async () => {
    const { storage, data } = memoryStorage();
    const store = createSiteStore(storage);

    await Promise.all([
      store.setEnabled("github.com", false),
      store.setEnabled("gist.github.com", false),
    ]);

    expect(data[SITE_OVERRIDES_KEY]).toEqual({ "github.com": false, "gist.github.com": false });
  });

  it("serializes rapid toggles for the same hostname without losing a toggle", async () => {
    const { storage, data } = memoryStorage();
    const store = createSiteStore(storage);

    const results = await Promise.all([store.toggle("github.com"), store.toggle("github.com")]);

    expect(results).toEqual([false, true]);
    expect(data[SITE_OVERRIDES_KEY]).toEqual({ "github.com": true });
    expect(await store.isEnabled("github.com")).toBe(true);
  });
});
