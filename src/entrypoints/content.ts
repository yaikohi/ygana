import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import "../styles/content.css";
import { containsJapanese } from "../core/kanji";
import { loadTokenizer } from "../core/tokenizer";
import { isSiteStateMessage } from "../core/site-state";
import { APPEARANCE_KEY, DEFAULT_APPEARANCE, parseAppearance } from "../core/appearance";
import { VOCABULARY_KEY } from "../core/vocabulary";
import { createAnnotator } from "../dom/annotator";
import { createPageObserver } from "../dom/observer";
import { createSiteStore } from "../dom/site-store";
import { createAppearanceStore } from "../dom/appearance-store";
import { applyFuriganaColor } from "../dom/furigana-color";
import { applyReadingStyle } from "../dom/reading-style";
import { applyHoverOnly } from "../dom/hover-only";
import { createDictionaryTooltip } from "../dom/dictionary-tooltip";
import { loadKanjiDictionary, loadWordDictionary } from "../dom/dictionary-loader";
import { createVocabularyStore } from "../dom/vocabulary-store";
import { extractContextSentence } from "../dom/context-sentence";

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_idle",
  main() {
    const hostname = location.hostname;
    if (!hostname) return;

    const store = createSiteStore(browser.storage.local);
    const appearanceStore = createAppearanceStore(browser.storage.local);
    const vocabularyStore = createVocabularyStore(browser.storage.local);
    let enabled = false;
    let appearance = { ...DEFAULT_APPEARANCE };
    const applyAppearance = () => {
      applyFuriganaColor(document, appearance);
      applyReadingStyle(document, appearance.readingStyle);
      applyHoverOnly(document, appearance.hoverOnly);
    };
    applyAppearance();
    let tokenizerPromise: ReturnType<typeof loadTokenizer> | null = null;
    let tokenizerFailed = false;

    const getTokenizer = () => {
      if (!tokenizerPromise) {
        const dictFile = browser.runtime.getURL("/dict/base.dat.gz");
        const load = loadTokenizer(dictFile.slice(0, dictFile.lastIndexOf("/") + 1));
        tokenizerPromise = load.then(
          (tokenizer) => {
            if (tokenizerFailed) {
              tokenizerFailed = false;
              const root = document.body ?? document.documentElement;
              if (root) {
                void annotator.processRoots([root]).catch((err) => console.warn("[ygana]", err));
              }
            }
            return tokenizer;
          },
          (err: unknown) => {
            tokenizerFailed = true;
            throw err;
          },
        );
      }
      return tokenizerPromise;
    };

    const annotator = createAnnotator(getTokenizer, {
      isActive: () => enabled,
      getReadingScript: () => appearance.readingScript,
    });
    let dictionaryPromise: ReturnType<typeof loadKanjiDictionary> | null = null;
    const getDictionary = () => {
      if (!dictionaryPromise) {
        const load = loadKanjiDictionary(browser.runtime.getURL("/data/kanjidic2.json.gz"));
        dictionaryPromise = load.catch((err: unknown) => {
          dictionaryPromise = null;
          throw err;
        });
      }
      return dictionaryPromise;
    };
    let wordDictionaryPromise: ReturnType<typeof loadWordDictionary> | null = null;
    const getWordDictionary = () => {
      if (!wordDictionaryPromise) {
        const load = loadWordDictionary(browser.runtime.getURL("/data/jmdict.json.gz"));
        wordDictionaryPromise = load.catch((err: unknown) => {
          wordDictionaryPromise = null;
          throw err;
        });
      }
      return wordDictionaryPromise;
    };
    const tooltip = createDictionaryTooltip({
      getDictionary,
      getWordDictionary,
      getShowIndividualKanji: () => appearance.showIndividualKanji,
      getReadingScript: () => appearance.readingScript,
      getContextSentence: (ruby) => extractContextSentence(ruby, document),
      getSource: () => ({ title: document.title, url: location.href }),
      onLookup: (lookup, hoveredAt) => {
        void vocabularyStore.recordLookup(lookup, hoveredAt).catch((err: unknown) => {
          console.warn("[ygana]", err);
        });
      },
      isSaved: (word, reading) => vocabularyStore.isSaved(word, reading),
      saveLookup: (lookup, hoveredAt, decision) =>
        vocabularyStore.saveWord(
          { ...lookup, hoveredAt, savedAt: Date.now() },
          decision ? { decision } : {},
        ),
    });
    browser.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;
      if (VOCABULARY_KEY in changes) tooltip.refreshSaved();
      if (!(APPEARANCE_KEY in changes)) return;
      const previousScript = appearance.readingScript;
      appearance = parseAppearance(changes[APPEARANCE_KEY]?.newValue);
      applyAppearance();
      if (appearance.readingScript !== previousScript) {
        annotator.updateReadings(document.body ?? document);
      }
      tooltip.refresh();
    });
    const observer = createPageObserver((roots) => processRoots(roots), {
      isOwnedNode: (node) => annotator.isOwnedNode(node),
    });

    const processRoots = (roots: Iterable<Node>) => {
      if (tokenizerFailed) tokenizerPromise = null;
      return annotator.processRoots(roots);
    };

    const applyEnabled = (nextEnabled: boolean) => {
      if (nextEnabled === enabled) return;
      enabled = nextEnabled;
      if (enabled) {
        observer.start();
        tooltip.start();
        if (document.body && containsJapanese(document.body.textContent ?? "")) {
          void processRoots([document.body]).catch((err) => console.warn("[ygana]", err));
        }
      } else {
        tooltip.stop();
        observer.stop();
        annotator.removeAnnotations(document.body ?? document);
      }
    };

    const enabledReady = store.isEnabled(hostname).catch(() => true);
    const appearanceReady = appearanceStore.get().then(
      (loaded) => {
        appearance = loaded;
        applyAppearance();
      },
      () => applyAppearance(),
    );
    const ready = Promise.all([enabledReady, appearanceReady]).then(([initialEnabled]) =>
      applyEnabled(initialEnabled),
    );

    browser.runtime.onMessage.addListener((message) => {
      if (!isSiteStateMessage(message) || message.hostname !== hostname) return;
      void ready.then(() => applyEnabled(message.enabled));
    });
  },
});
