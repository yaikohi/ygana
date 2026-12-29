const EXCLUDED_TAGS = [
  "head",
  "title",
  "script",
  "style",
  "noscript",
  "textarea",
  "input",
  "select",
  "option",
  "code",
  "pre",
  "kbd",
  "samp",
  "ruby",
  "rt",
  "rp",
  "svg",
  "math",
] as const;

const EXCLUDED_SELECTOR = [
  ...EXCLUDED_TAGS,
  '[contenteditable=""]',
  '[contenteditable="true"]',
  '[contenteditable="plaintext-only"]',
  '[translate="no"]',
  "[data-ygana-tooltip]",
].join(", ");

export function isExcluded(node: Node): boolean {
  const element = node instanceof Element ? node : node.parentElement;
  return element?.closest(EXCLUDED_SELECTOR) !== null && element !== null;
}
