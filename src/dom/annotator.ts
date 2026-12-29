import { planTextRun, type Segment } from "../core/annotate";
import { containsJapanese, containsKanji } from "../core/kanji";
import type { JapaneseTokenizer } from "../core/tokenizer";
import { isExcluded } from "./excluded";

export interface Annotator {
  processRoots(roots: Iterable<Node>): Promise<void>;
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

export function createAnnotator(getTokenizer: () => Promise<JapaneseTokenizer>): Annotator {
  const seen = new WeakMap<Text, string>();

  function makeRuby(surface: string, reading: string): HTMLElement {
    const ruby = document.createElement("ruby");
    ruby.className = "ygana-ruby";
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
        if (containsJapanese(text.nodeValue ?? "")) {
          current ??= [];
          current.push(text);
        }
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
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
    for (const segment of segments) {
      if (segment.kind === "ruby") {
        fragment.append(makeRuby(segment.text, segment.reading));
      } else {
        const textNode = document.createTextNode(segment.text);
        seen.set(textNode, segment.text);
        fragment.append(textNode);
      }
    }
    node.parentNode?.replaceChild(fragment, node);
  }

  async function processGroup(group: Text[]): Promise<void> {
    const snapshot = group.map((node) => node.nodeValue ?? "");
    if (group.every((node, index) => seen.get(node) === snapshot[index])) return;

    for (let i = 0; i < group.length; i++) seen.set(group[i]!, snapshot[i]!);

    const joined = snapshot.join("");
    if (!containsKanji(joined)) return;

    try {
      const tokenizer = await getTokenizer();
      const plans = planTextRun(snapshot, tokenizer.tokenize(joined));
      for (let i = 0; i < group.length; i++) {
        const node = group[i]!;
        const plan = plans[i];
        if (!plan || node.nodeValue !== snapshot[i]) continue;
        replaceWithSegments(node, plan);
      }
    } catch (err) {
      for (let i = 0; i < group.length; i++) {
        const node = group[i]!;
        if (seen.get(node) === snapshot[i]) seen.delete(node);
      }
      throw err;
    }
  }

  async function processRoots(roots: Iterable<Node>): Promise<void> {
    const groups: Text[][] = [];
    for (const root of roots) groups.push(...collectGroups(root));
    for (const group of groups) {
      try {
        await processGroup(group);
      } catch (err) {
        console.warn("[ygana]", err);
      }
    }
  }

  return { processRoots };
}
