import {
  resolveFuriganaBackground,
  resolveFuriganaColor,
  type AppearanceSettings,
} from "../core/appearance";

export const FURIGANA_COLOR_VAR = "--ygana-furigana-color";
export const FURIGANA_BACKGROUND_VAR = "--ygana-furigana-background";

export function applyFuriganaColor(
  doc: Document,
  appearance: AppearanceSettings,
  prefersDark: boolean,
): void {
  const style = doc.documentElement.style;
  style.setProperty(FURIGANA_COLOR_VAR, resolveFuriganaColor(appearance, prefersDark));
  style.setProperty(
    FURIGANA_BACKGROUND_VAR,
    resolveFuriganaBackground(appearance, prefersDark),
  );
}
