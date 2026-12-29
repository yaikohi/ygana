import { describe, expect, it } from "vitest";
import { containsJapanese, containsKanji, toHiragana } from "../../src/core/kanji";

describe("kanji helpers", () => {
  it("detects kanji and kana", () => {
    expect(containsKanji("今日はいい天気")).toBe(true);
    expect(containsKanji("ひらがなとカタカナ")).toBe(false);
    expect(containsJapanese("ひらがな")).toBe(true);
    expect(containsJapanese("English only")).toBe(false);
  });

  it("converts katakana readings to hiragana", () => {
    expect(toHiragana("キョウ")).toBe("きょう");
    expect(toHiragana("コーヒー")).toBe("こーひー");
    expect(toHiragana("ひらがな")).toBe("ひらがな");
  });
});
