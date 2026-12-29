import { beforeEach, describe, expect, it } from "vitest";
import type { Token } from "../../src/core/annotate";
import type { JapaneseTokenizer } from "../../src/core/tokenizer";
import { createAnnotator } from "../../src/dom/annotator";

const dictionary: Record<string, [string, string | undefined][]> = {
  "今日はいい天気ですね。": [
    ["今日", "キョウ"],
    ["は", "ハ"],
    ["いい", "イイ"],
    ["天気", "テンキ"],
    ["です", "デス"],
    ["ね", "ネ"],
    ["。", "。"],
  ],
  "漢字のテスト": [
    ["漢字", "カンジ"],
    ["の", "ノ"],
    ["テスト", "テスト"],
  ],
};

function fakeTokenizer(): JapaneseTokenizer {
  return {
    tokenize(text: string): readonly Token[] {
      const entry = dictionary[text];
      if (!entry) throw new Error(`unexpected tokenize input: ${text}`);
      return entry.map(([surface_form, reading]) => ({ surface_form, reading }));
    },
  };
}

function setup() {
  const annotator = createAnnotator(async () => fakeTokenizer());
  return annotator;
}

describe("annotator", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("annotates kanji text nodes with ruby", async () => {
    document.body.innerHTML = "<p id='target'>今日はいい天気ですね。</p>";
    await setup().processRoots([document.body]);

    const rubies = [...document.querySelectorAll("ruby")];
    expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(["今日", "天気"]);
    expect(rubies.map((r) => r.querySelector("rt")?.textContent)).toEqual(["きょう", "てんき"]);
    const base = [...(document.getElementById("target")?.childNodes ?? [])]
      .map((node) => (node.nodeType === Node.TEXT_NODE ? node.textContent : node.firstChild?.textContent))
      .join("");
    expect(base).toBe("今日はいい天気ですね。");
  });

  it("skips code ancestors, existing ruby, and editable regions", async () => {
    document.body.innerHTML = `
      <pre><code><span>今日はいい天気ですね。</span></code></pre>
      <ruby>漢字<rt>かんじ</rt></ruby>
      <div contenteditable="true">今日はいい天気ですね。</div>
      <p translate="no">今日はいい天気ですね。</p>
    `;
    await setup().processRoots([document.body]);

    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);
  });

  it("does not annotate the same text node twice", async () => {
    document.body.innerHTML = "<p>今日はいい天気ですね。</p>";
    const annotator = setup();
    const original = document.querySelector("p")?.firstChild;
    if (!(original instanceof Text)) throw new Error("expected text node");
    await annotator.processRoots([document.body]);
    await annotator.annotateTextNode(original);
    expect(document.querySelectorAll("ruby")).toHaveLength(2);
  });

  it("skips text without kanji", async () => {
    document.body.innerHTML = "<p>ひらがなとカタカナ</p>";
    await setup().processRoots([document.body]);
    expect(document.querySelectorAll("ruby")).toHaveLength(0);
  });
});
