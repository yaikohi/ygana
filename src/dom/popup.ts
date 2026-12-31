import { hostnameFromUrl } from "../core/site-state";

export interface PopupRuntime {
  getActiveTab(): Promise<{ url?: string | undefined } | undefined>;
  getSiteEnabled(hostname: string): Promise<boolean>;
  setSiteEnabled(hostname: string, enabled: boolean): Promise<void>;
  openOptions(hostname?: string): void;
}

export function activateTab(doc: Document, tab: string, focus = false): void {
  const buttons = Array.from(doc.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const index = buttons.findIndex((button) => button.dataset.tab === tab);
  if (index < 0) return;
  buttons.forEach((button, buttonIndex) => {
    const selected = buttonIndex === index;
    button.setAttribute("aria-selected", selected ? "true" : "false");
    button.tabIndex = selected ? 0 : -1;
    if (selected && focus) button.focus();
  });
  const tablist = buttons[index]?.closest<HTMLElement>('[role="tablist"]');
  tablist?.style.setProperty("--tab-index", String(index));
  if (tablist && buttons.length > 0) {
    tablist.style.setProperty("--tab-x", `${((index + 0.5) / buttons.length) * 100}%`);
  }
  const indicator = tablist?.querySelector<HTMLElement>(".tab-indicator");
  if (indicator) {
    indicator.classList.remove("is-clearing");
    void indicator.offsetWidth;
    indicator.classList.add("is-clearing");
    indicator.addEventListener("animationend", () => indicator.classList.remove("is-clearing"), {
      once: true,
    });
  }
  for (const panel of doc.querySelectorAll<HTMLElement>('[role="tabpanel"]')) {
    panel.hidden = panel.dataset.tab !== tab;
  }
}

function wireTabs(doc: Document): void {
  const tablist = doc.querySelector<HTMLElement>('[role="tablist"]');
  if (!tablist) return;
  const buttons = Array.from(tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  if (buttons.length === 0) return;
  const initial =
    buttons.find((button) => button.getAttribute("aria-selected") === "true")?.dataset.tab ??
    buttons[0]!.dataset.tab!;
  activateTab(doc, initial);
  tablist.addEventListener("click", (event) => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>('[role="tab"]');
    if (button && tablist.contains(button) && button.dataset.tab) {
      activateTab(doc, button.dataset.tab);
    }
  });
  tablist.addEventListener("keydown", (event) => {
    const current = buttons.findIndex((button) => button.getAttribute("aria-selected") === "true");
    if (current < 0) return;
    let target = current;
    if (event.key === "ArrowRight") target = (current + 1) % buttons.length;
    else if (event.key === "ArrowLeft") target = (current - 1 + buttons.length) % buttons.length;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = buttons.length - 1;
    else return;
    event.preventDefault();
    const next = buttons[target]?.dataset.tab;
    if (next) activateTab(doc, next, true);
  });
}

function setSiteStatus(
  doc: Document,
  text: string,
  state: "idle" | "pending" | "success" | "error",
): void {
  const status = doc.getElementById("site-status");
  if (!status) return;
  status.textContent = text;
  status.dataset.state = state;
  status.setAttribute("role", state === "error" ? "alert" : "status");
  status.setAttribute("aria-live", state === "error" ? "assertive" : "polite");
}

function hideSiteError(doc: Document): void {
  const error = doc.getElementById("site-error");
  if (error) error.hidden = true;
}

function showUnsupportedSite(doc: Document, message: string): void {
  const host = doc.getElementById("site-host");
  const controls = doc.getElementById("site-controls");
  const unsupported = doc.getElementById("site-unsupported");
  const hint = doc.getElementById("site-hint");
  const checkbox = doc.querySelector<HTMLInputElement>("#site-enabled");
  hideSiteError(doc);
  if (host) host.textContent = "Not a web page";
  if (controls) controls.hidden = true;
  if (unsupported) {
    unsupported.hidden = false;
    unsupported.textContent = message;
  }
  if (hint) hint.hidden = true;
  if (checkbox) {
    checkbox.checked = false;
    checkbox.disabled = true;
  }
}

function showSiteError(doc: Document, message: string): void {
  const host = doc.getElementById("site-host");
  const controls = doc.getElementById("site-controls");
  const unsupported = doc.getElementById("site-unsupported");
  const hint = doc.getElementById("site-hint");
  const error = doc.getElementById("site-error");
  const errorMessage = doc.getElementById("site-error-message");
  const retry = doc.querySelector<HTMLButtonElement>("#site-retry");
  const checkbox = doc.querySelector<HTMLInputElement>("#site-enabled");
  if (host) host.textContent = "Unavailable";
  if (controls) controls.hidden = true;
  if (unsupported) unsupported.hidden = true;
  if (hint) hint.hidden = true;
  if (errorMessage) errorMessage.textContent = message;
  if (error) error.hidden = false;
  if (retry) retry.disabled = false;
  if (checkbox) {
    checkbox.checked = false;
    checkbox.disabled = true;
  }
}

function pulseRipple(doc: Document): void {
  const track = doc.querySelector<HTMLElement>(".switch-track");
  if (!track) return;
  track.classList.remove("is-rippling");
  void track.offsetWidth;
  track.classList.add("is-rippling");
  track.addEventListener("animationend", () => track.classList.remove("is-rippling"), {
    once: true,
  });
}

function wireSiteControl(
  doc: Document,
  runtime: PopupRuntime,
  getHostname: () => string | null,
): void {
  const checkbox = doc.querySelector<HTMLInputElement>("#site-enabled");
  if (!checkbox) return;
  let saving = false;
  checkbox.addEventListener("change", async () => {
    if (saving) return;
    const hostname = getHostname();
    if (!hostname) return;
    const desired = checkbox.checked;
    saving = true;
    checkbox.disabled = true;
    setSiteStatus(doc, "Saving…", "pending");
    pulseRipple(doc);
    try {
      await runtime.setSiteEnabled(hostname, desired);
      setSiteStatus(doc, desired ? "On for this site" : "Off for this site", "success");
    } catch {
      checkbox.checked = !desired;
      setSiteStatus(doc, "Could not save. Your saved setting is unchanged.", "error");
    } finally {
      saving = false;
      checkbox.disabled = false;
    }
  });
}

export async function initPopup(doc: Document, runtime: PopupRuntime): Promise<void> {
  wireTabs(doc);
  let hostname: string | null = null;
  for (const button of doc.querySelectorAll<HTMLButtonElement>(
    "#open-options, #more-appearance-settings",
  )) {
    button.addEventListener("click", () => runtime.openOptions(hostname ?? undefined));
  }

  const host = doc.getElementById("site-host");
  const controls = doc.getElementById("site-controls");
  const unsupported = doc.getElementById("site-unsupported");
  const hint = doc.getElementById("site-hint");
  const retry = doc.querySelector<HTMLButtonElement>("#site-retry");
  const checkbox = doc.querySelector<HTMLInputElement>("#site-enabled");

  const loadSite = async (): Promise<void> => {
    hostname = null;
    hideSiteError(doc);
    if (checkbox) checkbox.disabled = true;
    if (retry) retry.disabled = true;
    if (controls) controls.hidden = true;
    if (unsupported) unsupported.hidden = true;
    if (host) host.textContent = "Checking…";
    if (hint) hint.hidden = false;

    let tab: { url?: string | undefined } | undefined;
    try {
      tab = await runtime.getActiveTab();
    } catch {
      showSiteError(doc, "Could not read the current tab.");
      return;
    }
    const resolved = hostnameFromUrl(tab?.url);
    if (!resolved) {
      showUnsupportedSite(
        doc,
        "Ygana works on http and https pages. Open a website to change its setting.",
      );
      return;
    }
    hostname = resolved;
    if (host) host.textContent = resolved;
    try {
      const enabled = await runtime.getSiteEnabled(resolved);
      if (checkbox) {
        checkbox.checked = enabled;
        checkbox.disabled = false;
      }
      if (controls) controls.hidden = false;
      setSiteStatus(doc, enabled ? "On for this site" : "Off for this site", "idle");
    } catch {
      showSiteError(doc, "Could not load this site's setting.");
    }
  };

  wireSiteControl(doc, runtime, () => hostname);
  retry?.addEventListener("click", () => {
    void loadSite();
  });

  await loadSite();
}
