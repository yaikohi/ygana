import { resolveFuriganaColor, type AppearanceSettings } from "../core/appearance";

export const FURIGANA_COLOR_VAR = "--ygana-furigana-color";

export function applyFuriganaColor(
  doc: Document,
  appearance: AppearanceSettings,
  prefersDark: boolean,
): void {
  doc.documentElement.style.setProperty(
    FURIGANA_COLOR_VAR,
    resolveFuriganaColor(appearance, prefersDark),
  );
}
