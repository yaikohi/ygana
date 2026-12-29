import { describe, expect, it } from "vitest";
import { planAnnotation, type Token } from "../../src/core/annotate";

function tokens(...pairs: [string, string | undefined][]): Token[] {
  return pairs.map(([surface_form, reading]) => ({ surface_form, reading }));
}

describe("planAnnotation", () => {
  it("builds ruby segments for kanji tokens with readings", () => {
    expect(
      planAnnotation(
        tokens(["今日", "キョウ"], ["は", "ハ"], ["いい", "イイ"], ["天気", "テンキ"], ["です", "デス"], ["ね", "ネ"], ["。", "。"]),
      ),
    ).toEqual([
      { kind: "ruby", text: "今日", reading: "きょう" },
      { kind: "text", text: "は" },
      { kind: "text", text: "いい" },
      { kind: "ruby", text: "天気", reading: "てんき" },
      { kind: "text", text: "です" },
      { kind: "text", text: "ね" },
      { kind: "text", text: "。" },
    ]);
  });

  it("returns null when there is nothing to annotate", () => {
    expect(planAnnotation(tokens(["ひらがな", "ヒラガナ"]))).toBeNull();
    expect(planAnnotation(tokens(["漢字", "漢字"]))).toBeNull();
    expect(planAnnotation(tokens(["漢字", undefined]))).toBeNull();
  });

  it("keeps non-kanji and missing-advance tokens as text", () => {
    expect(planAnnotation(tokens(["ABC", undefined], ["漢字", "カンジ"]))).toEqual([
      { kind: "text", text: "ABC" },
      { kind: "ruby", text: "漢字", reading: "かんじ" },
    ]);
  });
});
