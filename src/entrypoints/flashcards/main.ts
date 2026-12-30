import { browser } from "wxt/browser";
import { APPEARANCE_KEY, parseAppearance } from "../../core/appearance";
import { VOCABULARY_KEY } from "../../core/vocabulary";
import { createAppearanceStore } from "../../dom/appearance-store";
import { downloadText } from "../../dom/download";
import { mountFlashcards } from "../../dom/flashcards";
import { createVocabularyStore } from "../../dom/vocabulary-store";
import "../../styles/flashcards-page.css";

const root = document.getElementById("flashcards-root");
if (root) {
  const reveal = (): void => document.documentElement.classList.add("theme-ready");
  const appearanceStore = createAppearanceStore(browser.storage.local);
  const revealTimer = setTimeout(reveal, 1200);
  void appearanceStore
    .get()
    .then((settings) => {
      document.documentElement.dataset.theme = settings.theme;
    })
    .catch((err: unknown) => console.warn("[ygana]", err))
    .finally(() => {
      clearTimeout(revealTimer);
      reveal();
    });

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    if (changes[APPEARANCE_KEY]) {
      document.documentElement.dataset.theme = parseAppearance(
        changes[APPEARANCE_KEY].newValue,
      ).theme;
    }
  });

  mountFlashcards(root, {
    store: createVocabularyStore(browser.storage.local),
    surface: "manager",
    openManager() {
      window.focus();
    },
    download: downloadText,
    subscribe(listener) {
      const handler: Parameters<typeof browser.storage.onChanged.addListener>[0] = (
        changes,
        areaName,
      ) => {
        if (areaName === "local" && changes[VOCABULARY_KEY]) listener();
      };
      browser.storage.onChanged.addListener(handler);
      return () => browser.storage.onChanged.removeListener(handler);
    },
  });
}
