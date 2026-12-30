import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JapaneseTokenizer } from "../../src/core/tokenizer";
import { createAnnotator } from "../../src/dom/annotator";
import { createPageObserver } from "../../src/dom/observer";

function fakeTokenizer(): JapaneseTokenizer {
  return {
    tokenize(text: string) {
      return [{ surface_form: text, reading: text }];
    },
  };
}

function firstTextNode(element: Element): Text {
  const node = element.firstChild;
  if (!(node instanceof Text)) throw new Error(`expected text node in ${element.outerHTML}`);
  return node;
}

describe("excluded character-data mutations", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.head.innerHTML = "";
    document.body.innerHTML = "";
  });

  it.each([
    [
      "title",
      (): Text => {
        document.title = "before";
        const title = document.querySelector("title");
        if (!title) throw new Error("expected title");
        return firstTextNode(title);
      },
    ],
    [
      "head",
      (): Text => {
        const wrapper = document.createElement("div");
        wrapper.innerHTML = "<span>before</span>";
        document.head.append(wrapper);
        return firstTextNode(wrapper.querySelector("span")!);
      },
    ],
    [
      "code",
      (): Text => {
        document.body.innerHTML = "<code>before</code>";
        return firstTextNode(document.querySelector("code")!);
      },
    ],
    [
      "pre",
      (): Text => {
        document.body.innerHTML = "<pre>before</pre>";
        return firstTextNode(document.querySelector("pre")!);
      },
    ],
    [
      "contenteditable",
      (): Text => {
        document.body.innerHTML = '<div contenteditable="true">before</div>';
        return firstTextNode(document.querySelector("div")!);
      },
    ],
    [
      "translate=no",
      (): Text => {
        document.body.innerHTML = '<p translate="no">before</p>';
        return firstTextNode(document.querySelector("p")!);
      },
    ],
    [
      "existing ruby",
      (): Text => {
        document.body.innerHTML = "<ruby>漢字<rt>かんじ</rt></ruby>";
        return firstTextNode(document.querySelector("ruby")!);
      },
    ],
    [
      "existing rt",
      (): Text => {
        document.body.innerHTML = "<ruby>漢字<rt>かんじ</rt></ruby>";
        return firstTextNode(document.querySelector("rt")!);
      },
    ],
    [
      "textarea",
      (): Text => {
        document.body.innerHTML = "<textarea>before</textarea>";
        return firstTextNode(document.querySelector("textarea")!);
      },
    ],
    [
      "select option",
      (): Text => {
        document.body.innerHTML = "<select><option>before</option></select>";
        return firstTextNode(document.querySelector("option")!);
      },
    ],
  ])("ignores in-place updates inside %s", async (_name, makeTarget) => {
    const tokenizer = vi.fn(async () => fakeTokenizer());
    const annotator = createAnnotator(tokenizer);
    const observer = createPageObserver((roots) => annotator.processRoots(roots));

    const target = makeTarget();
    observer.start();

    target.data = "今日はいい天気ですね。";
    await vi.advanceTimersByTimeAsync(250);

    expect(tokenizer).not.toHaveBeenCalled();
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);
    expect(target.data).toBe("今日はいい天気ですね。");
    if (target.parentElement?.tagName.toLowerCase() === "title") {
      expect(document.title).toBe("今日はいい天気ですね。");
    }
    observer.stop();
  });

  it("keeps Japanese document.title updates plain text", async () => {
    const tokenizer = vi.fn(async () => fakeTokenizer());
    const annotator = createAnnotator(tokenizer);
    const observer = createPageObserver((roots) => annotator.processRoots(roots));
    observer.start();

    document.title = "日本語のタイトル";
    await vi.advanceTimersByTimeAsync(250);

    expect(document.title).toBe("日本語のタイトル");
    expect(document.querySelector("title")?.textContent).toBe("日本語のタイトル");
    expect(document.querySelectorAll("ruby.ygana-ruby")).toHaveLength(0);
    expect(tokenizer).not.toHaveBeenCalled();
    observer.stop();
  });
});
