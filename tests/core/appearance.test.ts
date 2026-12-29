import { describe, expect, it } from "vitest";
import {
  DEFAULT_APPEARANCE,
  isValidThemeColor,
  parseAppearance,
  resolveFuriganaColor,
  toColorInputValue,
} from "../../src/core/appearance";

describe("appearance settings", () => {
  it("uses auto theme and default colors when nothing is stored", () => {
    expect(parseAppearance(undefined)).toEqual({
      theme: "auto",
      lightColor: "#06c",
      darkColor: "#8ab4f8",
    });
    expect(DEFAULT_APPEARANCE).toEqual({
      theme: "auto",
      lightColor: "#06c",
      darkColor: "#8ab4f8",
    });
  });

  it("parses valid stored settings", () => {
    expect(
      parseAppearance({
        theme: "dark",
        lightColor: "#123456",
        darkColor: "#ABCDEF",
      }),
    ).toEqual({
      theme: "dark",
      lightColor: "#123456",
      darkColor: "#ABCDEF",
    });
    expect(parseAppearance({ theme: "light", lightColor: "#abc", darkColor: "#def" })).toEqual({
      theme: "light",
      lightColor: "#abc",
      darkColor: "#def",
    });
  });

  it("falls back per field for missing or invalid stored values", () => {
    expect(parseAppearance({ theme: "neon", lightColor: "#123456", darkColor: "#abcdef" })).toEqual({
      theme: "auto",
      lightColor: "#123456",
      darkColor: "#abcdef",
    });
    expect(parseAppearance({ theme: "dark", lightColor: "red", darkColor: "#12345" })).toEqual({
      theme: "dark",
      lightColor: "#06c",
      darkColor: "#8ab4f8",
    });
    expect(parseAppearance({ theme: 42, lightColor: 123, darkColor: null })).toEqual({
      theme: "auto",
      lightColor: "#06c",
      darkColor: "#8ab4f8",
    });
    expect(parseAppearance("bad")).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance(["bad"])).toEqual(DEFAULT_APPEARANCE);
  });

  it("validates hex colors only", () => {
    expect(isValidThemeColor("#06c")).toBe(true);
    expect(isValidThemeColor("#0066cc")).toBe(true);
    expect(isValidThemeColor("#GGG")).toBe(false);
    expect(isValidThemeColor("rgb(0, 0, 0)")).toBe(false);
    expect(isValidThemeColor("")).toBe(false);
    expect(isValidThemeColor(123)).toBe(false);
  });

  it("resolves light and dark colors for auto, light, and dark themes", () => {
    const settings = { theme: "auto" as const, lightColor: "#111", darkColor: "#222" };
    expect(resolveFuriganaColor(settings, false)).toBe("#111");
    expect(resolveFuriganaColor(settings, true)).toBe("#222");
    expect(resolveFuriganaColor({ ...settings, theme: "light" }, false)).toBe("#111");
    expect(resolveFuriganaColor({ ...settings, theme: "light" }, true)).toBe("#111");
    expect(resolveFuriganaColor({ ...settings, theme: "dark" }, false)).toBe("#222");
    expect(resolveFuriganaColor({ ...settings, theme: "dark" }, true)).toBe("#222");
  });

  it("expands shorthand colors for native color inputs", () => {
    expect(toColorInputValue("#06c")).toBe("#0066cc");
    expect(toColorInputValue("#8AB4F8")).toBe("#8ab4f8");
    expect(toColorInputValue("invalid")).toBe("#0066cc");
  });
});
