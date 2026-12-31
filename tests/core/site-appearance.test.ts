import { describe, expect, it } from "vitest";
import { DEFAULT_APPEARANCE, type AppearanceSettings } from "../../src/core/appearance";
import {
  SITE_APPEARANCES_KEY,
  hasSiteAppearanceOverrides,
  parseSiteAppearances,
  resolveSiteAppearance,
  siteAppearanceFor,
  siteProfileFromAppearance,
  withSiteAppearance,
} from "../../src/core/site-appearance";

const global: AppearanceSettings = {
  ...DEFAULT_APPEARANCE,
  theme: "dark",
  lightColor: "#112233",
  darkColor: "#aabbcc",
  readingScript: "katakana",
  readingStyle: "large",
  hoverOnly: false,
};

describe("site appearance profiles", () => {
  it("resolves overrides over the global appearance without mutating either object", () => {
    const overrides = { lightColor: "#445566", readingScript: "hiragana" as const };
    const resolved = resolveSiteAppearance(global, overrides);

    expect(resolved).toEqual({
      ...global,
      lightColor: "#445566",
      readingScript: "hiragana",
    });
    expect(global.lightColor).toBe("#112233");
    expect(overrides).toEqual({ lightColor: "#445566", readingScript: "hiragana" });
  });

  it("leaves the global appearance untouched when a site has no overrides", () => {
    expect(resolveSiteAppearance(global, {})).toEqual(global);
  });

  it("copies only the per-site profile fields when enabling a profile", () => {
    expect(siteProfileFromAppearance(global)).toEqual({
      lightColor: "#112233",
      darkColor: "#aabbcc",
      readingScript: "katakana",
      hoverOnly: false,
    });
  });

  it("parses valid profiles, drops empty or malformed entries, and ignores unknown hosts", () => {
    const parsed = parseSiteAppearances({
      "github.com": {
        lightColor: "#123456",
        darkColor: "bad",
        readingScript: "romaji",
        hoverOnly: true,
      },
      "example.com": {},
      "broken.test": "nope",
      "other.test": { readingScript: "katakana" },
    });

    expect(parsed).toEqual({
      "github.com": { lightColor: "#123456", hoverOnly: true },
      "other.test": { readingScript: "katakana" },
    });
    expect(parseSiteAppearances("nope")).toEqual({});
    expect(siteAppearanceFor(parsed, "github.com")).toEqual({
      lightColor: "#123456",
      hoverOnly: true,
    });
    expect(siteAppearanceFor(parsed, "missing.test")).toEqual({});
  });

  it("updates and deletes hostname entries immutably", () => {
    const initial = { "github.com": { hoverOnly: true } };
    const added = withSiteAppearance(initial, "example.com", { lightColor: "#000000" });
    expect(added).toEqual({
      "github.com": { hoverOnly: true },
      "example.com": { lightColor: "#000000" },
    });
    expect(initial).toEqual({ "github.com": { hoverOnly: true } });

    const removed = withSiteAppearance(added, "github.com", {});
    expect(removed).toEqual({ "example.com": { lightColor: "#000000" } });
    expect(SITE_APPEARANCES_KEY).toBe("siteAppearances");
  });

  it("recognizes whether any override is present", () => {
    expect(hasSiteAppearanceOverrides({})).toBe(false);
    expect(hasSiteAppearanceOverrides({ hoverOnly: true })).toBe(true);
    expect(hasSiteAppearanceOverrides({ lightColor: "#123456" })).toBe(true);
  });
});
