import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { SITE_STATE_MESSAGE } from "../../src/core/site-state";
import { APPEARANCE_KEY } from "../../src/core/appearance";
import type { Token } from "../../src/core/annotate";
import type { JapaneseTokenizer } from "../../src/core/tokenizer";
import {
  FURIGANA_BACKGROUND_VAR,
  FURIGANA_COLOR_VAR,
} from "../../src/dom/furigana-color";

const loadTokenizer = vi.fn();

vi.mock("../../src/core/tokenizer", () => ({
  loadTokenizer: (...args: unknown[]) => loadTokenizer(...args),
}));

import content from "../../src/entrypoints/content";

const startContent = () => (content as unknown as { main: () => void }).main();
const happyDom = (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM;

class FakeMediaQueryList extends EventTarget {
  matches: boolean;
  media = "(prefers-color-scheme: dark)";

  constructor(matches: boolean) {
    super();
    this.matches = matches;
  }

  setMatches(next: boolean): void {
    this.matches = next;
    this.dispatchEvent(new Event("change"));
  }
}

function fakeTokenizer(): JapaneseTokenizer {
  return {
    tokenize(text: string): readonly Token[] {
      if (text !== "漢字のテスト") throw new Error(`unexpected tokenize input: ${text}`);
      return [
        { surface_form: "漢字", reading: "カンジ" },
        { surface_form: "の", reading: "ノ" },
        { surface_form: "テスト", reading: "テスト" },
      ];
    },
  };
}

async function settle(): Promise<void> {
  for (let i = 0; i < 12; i++) await Promise.resolve();
}

function furiganaColor(): string {
  return document.documentElement.style.getPropertyValue(FURIGANA_COLOR_VAR);
}

function furiganaBackground(): string {
  return document.documentElement.style.getPropertyValue(FURIGANA_BACKGROUND_VAR);
}

function mockDarkPreference(initial: boolean): FakeMediaQueryList {
  const query = new FakeMediaQueryList(initial);
  vi.spyOn(window, "matchMedia").mockReturnValue(query as unknown as MediaQueryList);
  return query;
}

describe("content furigana theme colors", () => {
  let darkQuery: FakeMediaQueryList;

  beforeEach(() => {
    vi.restoreAllMocks();
    fakeBrowser.reset();
    loadTokenizer.mockReset();
    loadTokenizer.mockResolvedValue(fakeTokenizer());
    happyDom.setURL("http://localhost:8765/test.html");
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    document.documentElement.style.removeProperty(FURIGANA_COLOR_VAR);
    document.documentElement.style.removeProperty(FURIGANA_BACKGROUND_VAR);
    darkQuery = mockDarkPreference(false);
  });

  afterEach(async () => {
    await fakeBrowser.runtime.onMessage.trigger(
      { type: SITE_STATE_MESSAGE, hostname: "localhost", enabled: false },
      {},
      () => {},
    );
    await settle();
    vi.restoreAllMocks();
  });

  it("defaults to auto with light #06c and dark #8ab4f8 following system changes", async () => {
    document.body.innerHTML = "<p>漢字のテスト</p>";

    startContent();
    await settle();

    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(1);
    expect(furiganaColor()).toBe("#06c");
    expect(furiganaBackground()).toBe("#fff");

    darkQuery.setMatches(true);
    expect(furiganaColor()).toBe("#8ab4f8");
    expect(furiganaBackground()).toBe("#000");

    darkQuery.setMatches(false);
    expect(furiganaColor()).toBe("#06c");
    expect(furiganaBackground()).toBe("#fff");
  });

  it("uses explicit light and dark themes regardless of system preference", async () => {
    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { theme: "light", lightColor: "#112233", darkColor: "#445566" },
    });
    darkQuery = mockDarkPreference(true);
    document.body.innerHTML = "<p>漢字のテスト</p>";

    startContent();
    await settle();
    expect(furiganaColor()).toBe("#112233");
    expect(furiganaBackground()).toBe("#fff");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { theme: "dark", lightColor: "#112233", darkColor: "#445566" },
    });
    await settle();
    expect(furiganaColor()).toBe("#445566");
    expect(furiganaBackground()).toBe("#000");

    darkQuery.setMatches(false);
    expect(furiganaColor()).toBe("#445566");
    expect(furiganaBackground()).toBe("#000");
  });

  it("updates open pages immediately when appearance settings change in storage", async () => {
    document.body.innerHTML = "<p>漢字のテスト</p>";

    startContent();
    await settle();
    expect(furiganaColor()).toBe("#06c");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { theme: "auto", lightColor: "#111111", darkColor: "#222222" },
    });
    await settle();
    expect(furiganaColor()).toBe("#111111");

    darkQuery.setMatches(true);
    expect(furiganaColor()).toBe("#222222");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { theme: "light", lightColor: "#333333", darkColor: "#444444" },
    });
    await settle();
    expect(furiganaColor()).toBe("#333333");
  });

  it("loads saved settings on page start and falls back for invalid stored values", async () => {
    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { theme: "auto", lightColor: "#123456", darkColor: "#abcdef" },
    });
    document.body.innerHTML = "<p>漢字のテスト</p>";

    startContent();
    await settle();
    expect(furiganaColor()).toBe("#123456");

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: { theme: "invalid", lightColor: "bad", darkColor: 5 },
    });
    await settle();
    expect(furiganaColor()).toBe("#06c");

    darkQuery.setMatches(true);
    expect(furiganaColor()).toBe("#8ab4f8");
  });
});
