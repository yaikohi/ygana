import { browser } from "wxt/browser";
import { createAppearanceStore } from "../../dom/appearance-store";
import { initAppearanceForm } from "../../dom/appearance-form";
import "../../styles/options.css";

const reveal = (): void => document.documentElement.classList.add("theme-ready");
const revealTimer = setTimeout(reveal, 1200);
void initAppearanceForm(document, createAppearanceStore(browser.storage.local))
  .catch((err) => {
    console.warn("[ygana]", err);
    reveal();
  })
  .finally(() => clearTimeout(revealTimer));
