export const REVEAL_ALL_CLASS = "ygana-reveal-all";

export function applyRevealAll(doc: Document, enabled: boolean): void {
  doc.documentElement.classList.toggle(REVEAL_ALL_CLASS, enabled);
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest("input, textarea, select, [contenteditable]")) return true;
  return (target as HTMLElement).isContentEditable;
}
