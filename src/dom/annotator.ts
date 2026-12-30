import { planTextRun, type Segment } from "../core/annotate";
import type { ReadingScript } from "../core/appearance";
import { containsJapanese, containsKanji, toHiragana, toKatakana } from "../core/kanji";
import type { JapaneseTokenizer } from "../core/tokenizer";
import { isExcluded } from "./excluded";

interface Annotator {
  processRoots(roots: Iterable<Node>): Promise<void>;
  removeAnnotations(root?: ParentNode): void;
  updateReadings(root?: ParentNode): void;
}

interface AnnotatorOptions {
  isActive?: () => boolean;
  getReadingScript?: () => ReadingScript;
}

function convertReading(text: string, script: ReadingScript): string {
  return script === "katakana" ? toKatakana(text) : toHiragana(text);
}

const BLOCK_TAGS = new Set([
  "address",
  "article",
  "aside",
  "audio",
  "blockquote",
  "body",
  "br",
  "button",
  "canvas",
  "dd",
  "details",
  "dialog",
  "div",
  "dl",
  "dt",
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "hgroup",
  "hr",
  "iframe",
  "img",
  "li",
  "main",
  "nav",
  "ol",
  "p",
  "pre",
  "section",
  "table",
  "tbody",
  "td",
  "tfoot",
  "th",
  "thead",
  "tr",
  "ul",
  "video",
]);

function isBlockBoundary(element: Element): boolean {
  return BLOCK_TAGS.has(element.tagName.toLowerCase());
}

function isFlexOrGridContainer(element: Element | null): boolean {
  let current = element;
  while (current) {
    const view = current.ownerDocument.defaultView;
    if (!view) return false;
    const display = view.getComputedStyle(current).display;
    if (display === "contents") {
      current = current.parentElement;
      continue;
    }
    return (
      display === "flex" ||
      display === "inline-flex" ||
      display === "grid" ||
      display === "inline-grid"
    );
  }
  return false;
}

export function createAnnotator(
  getTokenizer: () => Promise<JapaneseTokenizer>,
  options: AnnotatorOptions = {},
): Annotator {
  const seen = new WeakMap<Text, string>();
  const isActive = options.isActive ?? (() => true);
  const getReadingScript = options.getReadingScript ?? (() => "hiragana");

  function makeRuby(surface: string, reading: string, word?: string): HTMLElement {
    const ruby = document.createElement("ruby");
    ruby.className = "ygana-ruby";
    ruby.setAttribute("tabindex", "0");
    if (word) ruby.setAttribute("data-ygana-word", word);
    ruby.append(document.createTextNode(surface));
    const rt = document.createElement("rt");
    rt.textContent = reading;
    ruby.append(rt);
    return ruby;
  }

  function collectGroups(root: Node): Text[][] {
    const groups: Text[][] = [];
    let current: Text[] | null = null;

    const flush = () => {
      if (current && current.length > 0) groups.push(current);
      current = null;
    };

    const walk = (node: Node): void => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node as Text;
        if (isExcluded(text)) {
          flush();
          return;
        }
        if (containsJapanese(text.nodeValue ?? "")) {
          current ??= [];
          current.push(text);
        }
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE)
        return;
      if (node.nodeType === Node.ELEMENT_NODE) {
        const element = node as Element;
        if (isExcluded(element)) {
          flush();
          return;
        }
        if (isBlockBoundary(element)) {
          flush();
          for (const child of element.childNodes) walk(child);
          flush();
          return;
        }
      }
      for (const child of node.childNodes) walk(child);
    };

    walk(root);
    flush();
    return groups;
  }

  function replaceWithSegments(node: Text, segments: readonly Segment[]): void {
    const fragment = document.createDocumentFragment();
    const wrapper = isFlexOrGridContainer(node.parentElement)
      ? document.createElement("span")
      : null;
    const container: ParentNode = wrapper ?? fragment;
    if (wrapper) wrapper.className = "ygana-run";
    for (const segment of segments) {
      if (segment.kind === "ruby") {
        container.append(makeRuby(segment.text, segment.reading, segment.word));
      } else {
        const textNode = document.createTextNode(segment.text);
        seen.set(textNode, segment.text);
        container.append(textNode);
      }
    }
    if (wrapper) fragment.append(wrapper);
    node.parentNode?.replaceChild(fragment, node);
  }

  function forgetGroup(group: Text[], snapshot: string[]): void {
    for (let i = 0; i < group.length; i++) {
      const node = group[i]!;
      if (seen.get(node) === snapshot[i]) seen.delete(node);
    }
  }

  async function processGroup(group: Text[]): Promise<void> {
    if (!isActive()) return;
    const snapshot = group.map((node) => node.nodeValue ?? "");
    if (group.every((node, index) => seen.get(node) === snapshot[index])) return;

    for (let i = 0; i < group.length; i++) seen.set(group[i]!, snapshot[i]!);

    const joined = snapshot.join("");
    if (!containsKanji(joined)) return;

    try {
      const tokenizer = await getTokenizer();
      if (!isActive()) {
        forgetGroup(group, snapshot);
        return;
      }
      const plans = planTextRun(snapshot, tokenizer.tokenize(joined), getReadingScript());
      for (let i = 0; i < group.length; i++) {
        if (!isActive()) {
          forgetGroup(group, snapshot);
          return;
        }
        const node = group[i]!;
        const plan = plans[i];
        if (!plan || node.nodeValue !== snapshot[i]) continue;
        replaceWithSegments(node, plan);
      }
    } catch (err) {
      forgetGroup(group, snapshot);
      throw err;
    }
  }

  async function processRoots(roots: Iterable<Node>): Promise<void> {
    const groups: Text[][] = [];
    for (const root of roots) {
      for (const group of collectGroups(root)) groups.push(group);
    }
    for (const group of groups) {
      try {
        await processGroup(group);
      } catch (err) {
        console.warn("[ygana]", err);
      }
    }
  }

  function removeAnnotations(root: ParentNode = document): void {
    const parents = new Set<Node>();
    for (const ruby of root.querySelectorAll("ruby.ygana-ruby")) {
      let surface = "";
      for (const child of ruby.childNodes) {
        if (child.nodeType === Node.ELEMENT_NODE) {
          const tag = (child as Element).tagName.toLowerCase();
          if (tag === "rt" || tag === "rp") continue;
        }
        surface += child.textContent ?? "";
      }
      const parent = ruby.parentNode;
      if (!parent) continue;
      parent.replaceChild(document.createTextNode(surface), ruby);
      parents.add(parent);
    }
    for (const run of root.querySelectorAll("span.ygana-run")) {
      const parent = run.parentNode;
      if (!parent) continue;
      while (run.firstChild) parent.insertBefore(run.firstChild, run);
      parent.removeChild(run);
      parents.add(parent);
    }
    for (const parent of parents) parent.normalize();
  }

  function updateReadings(root: ParentNode = document): void {
    const script = getReadingScript();
    for (const rt of root.querySelectorAll("ruby.ygana-ruby rt")) {
      rt.textContent = convertReading(rt.textContent ?? "", script);
    }
  }

  return { processRoots, removeAnnotations, updateReadings };
}
