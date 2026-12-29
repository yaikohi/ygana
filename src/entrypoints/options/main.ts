import { browser } from "wxt/browser";
import { createAppearanceStore } from "../../dom/appearance-store";
import { initAppearanceForm } from "../../dom/appearance-form";
import "../../styles/options.css";

void initAppearanceForm(document, createAppearanceStore(browser.storage.local)).catch((err) =>
  console.warn("[ygana]", err),
);
