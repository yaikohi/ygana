import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAnnotator } from "../../src/dom/annotator";
import { createPageObserver } from "../../src/dom/observer";
import type { JapaneseTokenizer } from "../../src/core/tokenizer";

const dictionary: Record<string, [string, string | undefined][]> = {
  "漢字のテスト": [
    ["漢字", "カンジ"],
    ["の", "ノ"],
    ["テスト", "テスト"],
  ],
};

function fakeTokenizer(): JapaneseTokenizer {
  return {
    tokenize(text: string) {
      const entry = dictionary[text];
      if (!entry) throw new Error(`unexpected tokenize input: ${text}`);
      return entry.map(([surface_form, reading]) => ({ surface_form, reading }));
    },
  };
}

describe("page observer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("batches added nodes and calls processRoots after debounce", async () => {
    const processRoots = vi.fn(async (_roots: Node[]) => {});
    const observer = createPageObserver(processRoots);
    observer.start();

    const first = document.createElement("p");
    first.textContent = "one";
    const second = document.createElement("p");
    second.textContent = "two";
    document.body.append(first);
    document.body.append(second);

    await vi.advanceTimersByTimeAsync(249);
    expect(processRoots).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(processRoots).toHaveBeenCalledTimes(1);
    expect(processRoots.mock.calls[0]?.[0]).toEqual([first, second]);
    observer.stop();
  });

  it("re-annotates characterData changes in place", async () => {
    document.body.innerHTML = "<p id='target'>これは</p>";
    const annotator = createAnnotator(async () => fakeTokenizer());
    await annotator.processRoots([document.body]);
    const text = document.getElementById("target")?.firstChild;
    if (!(text instanceof Text)) throw new Error("expected text node");

    const observer = createPageObserver((roots) => annotator.processRoots(roots));
    observer.start();
    text.data = "漢字のテスト";
    await vi.advanceTimersByTimeAsync(250);

    const ruby = document.querySelector("ruby");
    expect(ruby?.firstChild?.textContent).toBe("漢字");
    expect(ruby?.querySelector("rt")?.textContent).toBe("かんじ");
    observer.stop();
  });

  it("keeps annotating after document.body is replaced", async () => {
    document.body.innerHTML = "<p>empty</p>";
    const annotator = createAnnotator(async () => fakeTokenizer());
    await annotator.processRoots([document.body]);

    const observer = createPageObserver((roots) => annotator.processRoots(roots));
    observer.start();

    const replacement = document.createElement("body");
    replacement.innerHTML = "<p>漢字のテスト</p>";
    document.documentElement.replaceChild(replacement, document.body);
    await vi.advanceTimersByTimeAsync(250);

    expect(document.querySelector("ruby rt")?.textContent).toBe("かんじ");
    observer.stop();
  });

  it("stops processing after stop()", async () => {
    const processRoots = vi.fn(async (_roots: Node[]) => {});
    const observer = createPageObserver(processRoots);
    observer.start();
    observer.stop();

    document.body.append(document.createElement("p"));
    await vi.advanceTimersByTimeAsync(500);

    expect(processRoots).not.toHaveBeenCalled();
  });
});
