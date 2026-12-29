import type { ReadingScript } from "../core/appearance";
import { lookupKanjiEntries, type KanjiDictionary, type KanjiLookupEntry } from "../core/dictionary";
import { clampTooltipPosition } from "../core/tooltip-position";
import { isExcluded } from "./excluded";

const TOOLTIP_CLASS = "ygana-dictionary-tooltip";
const TOOLTIP_ATTRIBUTE = "data-ygana-tooltip";

export interface DictionaryTooltipOptions {
  getDictionary: () => Promise<KanjiDictionary>;
  getReadingScript: () => ReadingScript;
  doc?: Document;
}

export interface DictionaryTooltip {
  start(): void;
  stop(): void;
  hide(): void;
  refresh(): void;
}

function rubyBaseText(ruby: Element): string {
  let text = "";
  for (const child of ruby.childNodes) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      const tag = (child as Element).tagName.toLowerCase();
      if (tag === "rt" || tag === "rp") continue;
    }
    text += child.textContent ?? "";
  }
  return text;
}

function yganaRubyFromEvent(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const ruby = target.closest("ruby.ygana-ruby");
  if (!ruby) return null;
  if (isExcluded(ruby.parentElement ?? ruby)) return null;
  return ruby as HTMLElement;
}

function renderEntries(doc: Document, container: HTMLElement, entries: KanjiLookupEntry[]): void {
  container.replaceChildren();
  for (const entry of entries) {
    const item = doc.createElement("div");
    item.className = "ygana-dictionary-entry";
    item.setAttribute("data-kanji", entry.kanji);

    const kanji = doc.createElement("div");
    kanji.className = "ygana-dictionary-kanji";
    kanji.textContent = entry.kanji;
    item.append(kanji);

    const readings = doc.createElement("div");
    readings.className = "ygana-dictionary-readings";
    if (entry.on.length > 0) {
      const on = doc.createElement("span");
      on.className = "ygana-dictionary-on";
      on.textContent = `On: ${entry.on.join(", ")}`;
      readings.append(on);
    }
    if (entry.kun.length > 0) {
      const kun = doc.createElement("span");
      kun.className = "ygana-dictionary-kun";
      kun.textContent = `Kun: ${entry.kun.join(", ")}`;
      readings.append(kun);
    }
    if (readings.childNodes.length > 0) item.append(readings);

    if (entry.meanings.length > 0) {
      const meanings = doc.createElement("div");
      meanings.className = "ygana-dictionary-meanings";
      meanings.textContent = entry.meanings.join("; ");
      item.append(meanings);
    }

    container.append(item);
  }
}

export function createDictionaryTooltip(options: DictionaryTooltipOptions): DictionaryTooltip {
  const doc = options.doc ?? document;
  let started = false;
  let tooltip: HTMLElement | null = null;
  let activeRuby: HTMLElement | null = null;
  let visible = false;
  let showToken = 0;

  const getTooltip = (): HTMLElement => {
    if (!tooltip || !tooltip.isConnected) {
      tooltip = doc.createElement("div");
      tooltip.className = TOOLTIP_CLASS;
      tooltip.setAttribute(TOOLTIP_ATTRIBUTE, "");
      tooltip.setAttribute("role", "tooltip");
      tooltip.hidden = true;
      (doc.body ?? doc.documentElement).append(tooltip);
    }
    return tooltip;
  };

  const hide = (): void => {
    showToken++;
    activeRuby = null;
    visible = false;
    if (tooltip) tooltip.hidden = true;
  };

  const position = (ruby: HTMLElement, element: HTMLElement): void => {
    const wasHidden = element.hidden;
    element.hidden = false;
    element.style.visibility = "hidden";
    const anchorRect = ruby.getBoundingClientRect();
    const tooltipRect = element.getBoundingClientRect();
    const view = doc.defaultView;
    const viewport = {
      width: view?.innerWidth ?? doc.documentElement.clientWidth,
      height: view?.innerHeight ?? doc.documentElement.clientHeight,
    };
    const anchorWidth = anchorRect.width || anchorRect.right - anchorRect.left;
    const tooltipWidth = tooltipRect.width || element.offsetWidth;
    const tooltipHeight = tooltipRect.height || element.offsetHeight;
    const position = clampTooltipPosition(
      { left: anchorRect.left, top: anchorRect.top, bottom: anchorRect.bottom, width: anchorWidth },
      { width: tooltipWidth, height: tooltipHeight },
      viewport,
    );
    element.style.left = `${position.left}px`;
    element.style.top = `${position.top}px`;
    element.style.visibility = "";
    if (wasHidden) element.hidden = false;
  };

  const showFor = async (ruby: HTMLElement, force = false): Promise<void> => {
    if (!force && activeRuby === ruby && visible && tooltip?.isConnected) return;
    if (activeRuby && activeRuby !== ruby && tooltip) {
      tooltip.hidden = true;
      visible = false;
    }
    const token = ++showToken;
    activeRuby = ruby;
    const script = options.getReadingScript();
    let dictionary: KanjiDictionary;
    try {
      dictionary = await options.getDictionary();
    } catch (err) {
      if (token === showToken) activeRuby = null;
      console.warn("[ygana]", err);
      return;
    }
    if (token !== showToken) return;
    if (!ruby.isConnected) {
      activeRuby = null;
      return;
    }
    const entries = lookupKanjiEntries(rubyBaseText(ruby), dictionary, script);
    if (entries.length === 0) {
      hide();
      return;
    }
    const element = getTooltip();
    renderEntries(doc, element, entries);
    position(ruby, element);
    visible = true;
  };

  const onPointerOver = (event: Event): void => {
    const ruby = yganaRubyFromEvent(event.target);
    if (ruby) void showFor(ruby);
  };

  const onPointerOut = (event: Event): void => {
    if (!activeRuby) return;
    const target = event.target;
    if (!(target instanceof Node) || !activeRuby.contains(target)) return;
    const related = event instanceof PointerEvent ? event.relatedTarget : null;
    if (related instanceof Node && activeRuby.contains(related)) return;
    hide();
  };

  const onFocusIn = (event: Event): void => {
    const ruby = yganaRubyFromEvent(event.target);
    if (ruby) void showFor(ruby);
  };

  const onFocusOut = (event: Event): void => {
    if (!activeRuby) return;
    const target = event.target;
    if (!(target instanceof Node) || !activeRuby.contains(target)) return;
    const related = event instanceof FocusEvent ? event.relatedTarget : null;
    if (related instanceof Node && activeRuby.contains(related)) return;
    hide();
  };

  const onKeyDown = (event: Event): void => {
    if (event instanceof KeyboardEvent && event.key === "Escape" && visible) hide();
  };

  return {
    start() {
      if (started) return;
      started = true;
      doc.addEventListener("pointerover", onPointerOver);
      doc.addEventListener("pointerout", onPointerOut);
      doc.addEventListener("focusin", onFocusIn);
      doc.addEventListener("focusout", onFocusOut);
      doc.addEventListener("keydown", onKeyDown);
    },
    stop() {
      if (started) {
        doc.removeEventListener("pointerover", onPointerOver);
        doc.removeEventListener("pointerout", onPointerOut);
        doc.removeEventListener("focusin", onFocusIn);
        doc.removeEventListener("focusout", onFocusOut);
        doc.removeEventListener("keydown", onKeyDown);
        started = false;
      }
      hide();
      if (tooltip) {
        tooltip.remove();
        tooltip = null;
      }
    },
    hide,
    refresh() {
      if (!visible || !activeRuby) return;
      if (!activeRuby.isConnected) {
        hide();
        return;
      }
      void showFor(activeRuby, true);
    },
  };
}
