import { describe, expect, it } from "vitest";
import { SITE_APPEARANCES_KEY } from "../../src/core/site-appearance";
import { createSiteAppearanceStore } from "../../src/dom/site-appearance-store";
import type { StorageArea } from "../../src/dom/site-store";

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

describe("site appearance store", () => {
  it("returns an empty profile without writing storage", async () => {
    const { storage, data } = memoryStorage();
    const store = createSiteAppearanceStore(storage);

    expect(await store.get("github.com")).toEqual({});
    expect(data).toEqual({});
  });

  it("persists overrides for one hostname and reads them back", async () => {
    const { storage, data } = memoryStorage();
    const store = createSiteAppearanceStore(storage);
    const overrides = {
      lightColor: "#123456",
      darkColor: "#abcdef",
      readingScript: "katakana" as const,
      hoverOnly: false,
    };

    expect(await store.save("github.com", overrides)).toEqual(overrides);
    expect(data[SITE_APPEARANCES_KEY]).toEqual({ "github.com": overrides });
    expect(await createSiteAppearanceStore(storage).get("github.com")).toEqual(overrides);
    expect(await store.get("gist.github.com")).toEqual({});
  });

  it("removes the hostname entry when the profile is cleared", async () => {
    const { storage, data } = memoryStorage({
      [SITE_APPEARANCES_KEY]: {
        "github.com": { hoverOnly: false },
        "example.com": { readingScript: "katakana" },
      },
    });
    const store = createSiteAppearanceStore(storage);

    expect(await store.save("github.com", {})).toEqual({});
    expect(data[SITE_APPEARANCES_KEY]).toEqual({
      "example.com": { readingScript: "katakana" },
    });
  });

  it("serializes concurrent saves so different hostnames are not lost", async () => {
    const { storage, data } = memoryStorage();
    const store = createSiteAppearanceStore(storage);

    await Promise.all([
      store.save("github.com", { hoverOnly: true }),
      store.save("example.com", { readingScript: "katakana" }),
    ]);

    expect(data[SITE_APPEARANCES_KEY]).toEqual({
      "github.com": { hoverOnly: true },
      "example.com": { readingScript: "katakana" },
    });
  });

  it("normalizes malformed stored data to an empty profile", async () => {
    const { storage } = memoryStorage({
      [SITE_APPEARANCES_KEY]: { "github.com": { lightColor: "bad", hoverOnly: true } },
    });
    const store = createSiteAppearanceStore(storage);

    expect(await store.get("github.com")).toEqual({ hoverOnly: true });
    expect(
      await createSiteAppearanceStore(memoryStorage({ [SITE_APPEARANCES_KEY]: 42 }).storage).get(
        "github.com",
      ),
    ).toEqual({});
  });
});
