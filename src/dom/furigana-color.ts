import {
  resolveFuriganaBackground,
  resolveFuriganaColor,
  type AppearanceSettings,
} from "../core/appearance";

export const FURIGANA_COLOR_VAR = "--ygana-furigana-color";
export const FURIGANA_BACKGROUND_VAR = "--ygana-furigana-background";
export const TOOLTIP_BACKGROUND_VAR = "--ygana-tooltip-background";
export const TOOLTIP_TEXT_VAR = "--ygana-tooltip-text";
export const TOOLTIP_MUTED_VAR = "--ygana-tooltip-muted";
export const TOOLTIP_BORDER_VAR = "--ygana-tooltip-border";
export const TOOLTIP_DIVIDER_VAR = "--ygana-tooltip-divider";
export const TOOLTIP_ACCENT_VAR = "--ygana-tooltip-accent";

const LIGHT_TOOLTIP = {
  background: "#f7fbfa",
  text: "#102522",
  muted: "#3f5f59",
  border: "#5e817a",
  divider: "rgba(16, 37, 34, 0.14)",
  accent: "#1c5b53",
};

const DARK_TOOLTIP = {
  background: "#10201e",
  text: "#ecf6f3",
  muted: "#b2c8c2",
  border: "#6b8f88",
  divider: "rgba(236, 246, 243, 0.18)",
  accent: "#9ed9cf",
};

export function applyFuriganaColor(doc: Document, appearance: AppearanceSettings): void {
  const style = doc.documentElement.style;
  style.setProperty(FURIGANA_COLOR_VAR, resolveFuriganaColor(appearance));
  style.setProperty(FURIGANA_BACKGROUND_VAR, resolveFuriganaBackground(appearance));
  const tooltip = appearance.theme === "dark" ? DARK_TOOLTIP : LIGHT_TOOLTIP;
  style.setProperty(TOOLTIP_BACKGROUND_VAR, tooltip.background);
  style.setProperty(TOOLTIP_TEXT_VAR, tooltip.text);
  style.setProperty(TOOLTIP_MUTED_VAR, tooltip.muted);
  style.setProperty(TOOLTIP_BORDER_VAR, tooltip.border);
  style.setProperty(TOOLTIP_DIVIDER_VAR, tooltip.divider);
  style.setProperty(TOOLTIP_ACCENT_VAR, tooltip.accent);
}
