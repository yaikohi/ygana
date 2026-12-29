export const HOVER_ONLY_CLASS = "ygana-hover-only";

export function applyHoverOnly(doc: Document, enabled: boolean): void {
  doc.documentElement.classList.toggle(HOVER_ONLY_CLASS, enabled);
  for (const ruby of doc.querySelectorAll<HTMLElement>("ruby.ygana-ruby")) {
    if (enabled) {
      ruby.setAttribute("tabindex", "0");
    } else {
      ruby.removeAttribute("tabindex");
    }
  }
}
