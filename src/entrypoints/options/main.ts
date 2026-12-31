import { browser } from "wxt/browser";
import { hostnameFromUrl } from "../../core/site-state";
import { createAppearanceStore } from "../../dom/appearance-store";
import { initAppearanceForm } from "../../dom/appearance-form";
import { createSiteAppearanceStore } from "../../dom/site-appearance-store";
import { initSiteAppearanceForm } from "../../dom/site-appearance-form";
import "../../styles/options.css";

const reveal = (): void => document.documentElement.classList.add("theme-ready");
const revealTimer = setTimeout(reveal, 1200);

const siteParam = new URLSearchParams(window.location.search).get("site")?.trim();
const siteHostname = (() => {
  if (!siteParam) return null;
  const resolved = hostnameFromUrl(`https://${siteParam}`);
  return resolved && resolved === siteParam.toLowerCase() ? resolved : null;
})();

const appearanceStore = createAppearanceStore(browser.storage.local);
const tasks: Array<Promise<unknown>> = [initAppearanceForm(document, appearanceStore)];
if (siteHostname) {
  tasks.push(
    initSiteAppearanceForm(
      document,
      createSiteAppearanceStore(browser.storage.local),
      appearanceStore,
      siteHostname,
    ),
  );
}

void Promise.all(tasks)
  .catch((err: unknown) => {
    console.warn("[ygana]", err);
    reveal();
  })
  .finally(() => clearTimeout(revealTimer));
