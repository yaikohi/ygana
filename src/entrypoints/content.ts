import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import "../styles/content.css";
import { containsJapanese } from "../core/kanji";
import { loadTokenizer } from "../core/tokenizer";
import { isSiteStateMessage } from "../core/site-state";
import { createAnnotator } from "../dom/annotator";
import { createPageObserver } from "../dom/observer";
import { createSiteStore } from "../dom/site-store";

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_idle",
  main() {
    const hostname = location.hostname;
    if (!hostname) return;

    const store = createSiteStore(browser.storage.local);
    let enabled = false;
    let tokenizerPromise: ReturnType<typeof loadTokenizer> | null = null;

    const getTokenizer = () => {
      if (!tokenizerPromise) {
        const dictFile = browser.runtime.getURL("/dict/base.dat.gz");
        tokenizerPromise = loadTokenizer(dictFile.slice(0, dictFile.lastIndexOf("/") + 1));
      }
      return tokenizerPromise;
    };

    const annotator = createAnnotator(getTokenizer, { isActive: () => enabled });
    const observer = createPageObserver((roots) => annotator.processRoots(roots));

    const applyEnabled = (nextEnabled: boolean) => {
      if (nextEnabled === enabled) return;
      enabled = nextEnabled;
      if (enabled) {
        observer.start();
        if (document.body && containsJapanese(document.body.textContent ?? "")) {
          void annotator
            .processRoots([document.body])
            .catch((err) => console.warn("[ygana]", err));
        }
      } else {
        observer.stop();
        annotator.removeAnnotations(document.body ?? document);
      }
    };

    const ready = store
      .isEnabled(hostname)
      .catch(() => true)
      .then((initialEnabled) => applyEnabled(initialEnabled));

    browser.runtime.onMessage.addListener((message) => {
      if (!isSiteStateMessage(message) || message.hostname !== hostname) return;
      void ready.then(() => applyEnabled(message.enabled));
    });
  },
});
