(() => {
  const KANJI = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3005]/;
  const JAPANESE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3005]/;
  const EXCLUDED = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEXTAREA",
    "INPUT",
    "SELECT",
    "OPTION",
    "CODE",
    "PRE",
    "KBD",
    "SAMP",
    "RUBY",
    "RT",
    "RP",
    "SVG",
    "MATH",
  ]);

  let tokenizerPromise = null;
  const processed = new WeakSet();
  let observer = null;

  function toHiragana(text) {
    return text.replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  }

  function isExcluded(node) {
    const el = node.parentElement;
    if (!el) return true;
    if (EXCLUDED.has(el.tagName)) return true;
    return Boolean(el.closest('[contenteditable=""], [contenteditable="true"], [translate="no"]'));
  }

  function loadTokenizer() {
    if (tokenizerPromise) return tokenizerPromise;
    tokenizerPromise = new Promise((resolve, reject) => {
      globalThis.kuromoji.builder({ dicPath: browser.runtime.getURL("vendor/dict/") }).build((err, tokenizer) => {
        if (err) reject(err);
        else resolve(tokenizer);
      });
    });
    return tokenizerPromise;
  }

  function makeRuby(surface, reading) {
    const ruby = document.createElement("ruby");
    ruby.className = "ygana-ruby";
    ruby.append(document.createTextNode(surface));
    const rt = document.createElement("rt");
    rt.textContent = reading;
    ruby.append(rt);
    return ruby;
  }

  async function annotateTextNode(node) {
    if (processed.has(node)) return;
    processed.add(node);
    const text = node.nodeValue;
    if (!text || !KANJI.test(text) || isExcluded(node)) return;

    const tokenizer = await loadTokenizer();
    const tokens = tokenizer.tokenize(text);
    const annotatable = tokens.some(
      (t) => KANJI.test(t.surface_form) && t.reading && t.reading !== t.surface_form
    );
    if (!annotatable) return;

    const frag = document.createDocumentFragment();
    for (const token of tokens) {
      const surface = token.surface_form;
      const reading = token.reading ? toHiragana(token.reading) : "";
      if (KANJI.test(surface) && reading && reading !== surface && !/^[\u30a0-\u30ff]+$/.test(surface)) {
        frag.append(makeRuby(surface, reading));
      } else {
        frag.append(document.createTextNode(surface));
      }
    }
    node.parentNode?.replaceChild(frag, node);
  }

  function collectTextNodes(root, out) {
    if (root.nodeType === Node.TEXT_NODE) {
      if (JAPANESE.test(root.nodeValue ?? "")) out.push(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
    if (root.nodeType === Node.ELEMENT_NODE && (EXCLUDED.has(root.tagName) || root.matches?.('[contenteditable=""], [contenteditable="true"], [translate="no"]'))) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (JAPANESE.test(n.nodeValue ?? "") && !isExcluded(n)) out.push(n);
    }
  }

  async function processRoots(roots) {
    const nodes = [];
    for (const root of roots) collectTextNodes(root, nodes);
    for (const node of nodes) {
      try {
        await annotateTextNode(node);
      } catch (err) {
        console.warn("[ygana]", err);
      }
    }
  }

  async function scanAll() {
    if (!document.body) return;
    observer?.disconnect();
    try {
      await processRoots([document.body]);
    } finally {
      observer?.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    }
  }

  function startObserver() {
    let timer = null;
    const pending = new Set();
    observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "characterData") pending.add(m.target);
        else for (const node of m.addedNodes) pending.add(node);
      }
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const roots = [...pending];
        pending.clear();
        if (!roots.length) return;
        observer.disconnect();
        try {
          await processRoots(roots);
        } finally {
          observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
        }
      }, 250);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }

  if (!document.body) return;
  startObserver();
  scanAll().catch((err) => console.warn("[ygana]", err));
})();
