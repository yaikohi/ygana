import { planAnnotation } from "../core/annotate";
import { containsJapanese, containsKanji } from "../core/kanji";
import type { JapaneseTokenizer } from "../core/tokenizer";
import { isExcluded } from "./excluded";

export interface Annotator {
  annotateTextNode(node: Text): Promise<void>;
  processRoots(roots: Iterable<Node>): Promise<void>;
}

export function createAnnotator(getTokenizer: () => Promise<JapaneseTokenizer>): Annotator {
  const processed = new WeakSet<Text>();

  function makeRuby(surface: string, reading: string): HTMLElement {
    const ruby = document.createElement("ruby");
    ruby.className = "ygana-ruby";
    ruby.append(document.createTextNode(surface));
    const rt = document.createElement("rt");
    rt.textContent = reading;
    ruby.append(rt);
    return ruby;
  }

  async function annotateTextNode(node: Text): Promise<void> {
    if (processed.has(node)) return;
    processed.add(node);

    const text = node.nodeValue ?? "";
    if (!text || !containsKanji(text) || isExcluded(node)) return;

    const tokenizer = await getTokenizer();
    const segments = planAnnotation(tokenizer.tokenize(text));
    if (!segments) return;

    const fragment = document.createDocumentFragment();
    for (const segment of segments) {
      if (segment.kind === "ruby") {
        fragment.append(makeRuby(segment.text, segment.reading));
      } else {
        const textNode = document.createTextNode(segment.text);
        processed.add(textNode);
        fragment.append(textNode);
      }
    }
    node.parentNode?.replaceChild(fragment, node);
  }

  function collectTextNodes(root: Node, out: Text[]): void {
    if (root.nodeType === Node.TEXT_NODE) {
      const text = root as Text;
      if (containsJapanese(text.nodeValue ?? "")) out.push(text);
      return;
    }
    if (root.nodeType === Node.ELEMENT_NODE && isExcluded(root)) return;
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let current: Node | null;
    while ((current = walker.nextNode())) {
      const text = current as Text;
      if (containsJapanese(text.nodeValue ?? "") && !isExcluded(text)) out.push(text);
    }
  }

  async function processRoots(roots: Iterable<Node>): Promise<void> {
    const nodes: Text[] = [];
    for (const root of roots) collectTextNodes(root, nodes);
    for (const node of nodes) {
      try {
        await annotateTextNode(node);
      } catch (err) {
        console.warn("[ygana]", err);
      }
    }
  }

  return { annotateTextNode, processRoots };
}
