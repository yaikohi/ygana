import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import "../styles/content.css";
import { containsJapanese } from "../core/kanji";
import { loadTokenizer } from "../core/tokenizer";
import { createAnnotator } from "../dom/annotator";
import { createPageObserver } from "../dom/observer";

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_idle",
  main() {
    let tokenizerPromise: ReturnType<typeof loadTokenizer> | null = null;
    const getTokenizer = () => {
      if (!tokenizerPromise) {
        const dictFile = browser.runtime.getURL("/dict/base.dat.gz");
        tokenizerPromise = loadTokenizer(dictFile.slice(0, dictFile.lastIndexOf("/") + 1));
      }
      return tokenizerPromise;
    };

    const annotator = createAnnotator(getTokenizer);
    const observer = createPageObserver((roots) => annotator.processRoots(roots));
    observer.start();

    if (document.body && containsJapanese(document.body.textContent ?? "")) {
      void annotator.processRoots([document.body]).catch((err) => console.warn("[ygana]", err));
    }
  },
});
