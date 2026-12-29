import { describe, expect, it } from "vitest";
import { lookupKanjiEntries, parseKanjiDictionary, type KanjiDictionary } from "../../src/core/dictionary";

const dictionary: KanjiDictionary = {
  今: { on: ["コン", "キン"], kun: ["いま"], meanings: ["now"] },
  日: {
    on: ["ニチ", "ジツ"],
    kun: ["ひ", "-び", "-か"],
    meanings: ["day", "sun", "Japan", "counter for days", "extra"],
  },
  語: { on: ["ゴ"], kun: ["かた.る"], meanings: ["word", "speech", "language"] },
};

describe("kanji dictionary parsing", () => {
  it("accepts a keyed payload and filters malformed entries and lists", () => {
    const parsed = parseKanjiDictionary({
      今: { on: [" コン ", 42, ""], kun: "いま", meanings: ["now", "  "] },
      空: { on: [], kun: [], meanings: [] },
      bad: null,
      語: { on: ["ゴ"], kun: ["かた.る"], meanings: ["a", "b", "c", "d", "e"] },
    });
    expect(parsed).toEqual({
      今: { on: ["コン"], kun: [], meanings: ["now"] },
      語: { on: ["ゴ"], kun: ["かた.る"], meanings: ["a", "b", "c", "d"] },
    });
  });

  it("rejects non-object payloads", () => {
    expect(() => parseKanjiDictionary(null)).toThrow();
    expect(() => parseKanjiDictionary([])).toThrow();
    expect(() => parseKanjiDictionary("kanji")).toThrow();
  });
});

describe("kanji lookup", () => {
  it("returns unique kanji entries in base-text order and skips missing kanji", () => {
    const entries = lookupKanjiEntries("今日本語今漢", dictionary);
    expect(entries.map((entry) => entry.kanji)).toEqual(["今", "日", "語"]);
    expect(entries[0]).toEqual({
      kanji: "今",
      on: ["こん", "きん"],
      kun: ["いま"],
      meanings: ["now"],
    });
    expect(entries[1]?.meanings).toHaveLength(4);
  });

  it("converts on and kun readings into the configured script", () => {
    const hiragana = lookupKanjiEntries("日", dictionary, "hiragana")[0];
    expect(hiragana?.on).toEqual(["にち", "じつ"]);
    expect(hiragana?.kun).toEqual(["ひ", "-び", "-か"]);

    const katakana = lookupKanjiEntries("日", dictionary, "katakana")[0];
    expect(katakana?.on).toEqual(["ニチ", "ジツ"]);
    expect(katakana?.kun).toEqual(["ヒ", "-ビ", "-カ"]);
  });

  it("returns no entries for kana-only text or entirely missing kanji", () => {
    expect(lookupKanjiEntries("ひらがな", dictionary)).toEqual([]);
    expect(lookupKanjiEntries("漢", dictionary)).toEqual([]);
  });
});
