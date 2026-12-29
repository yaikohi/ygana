import { containsKanji, toHiragana } from "./kanji";

export interface Token {
  surface_form: string;
  reading?: string | undefined;
}

export type Segment =
  | { kind: "text"; text: string }
  | { kind: "ruby"; text: string; reading: string };

export function planAnnotation(tokens: readonly Token[]): Segment[] | null {
  const segments: Segment[] = [];
  let annotatable = false;

  for (const token of tokens) {
    const surface = token.surface_form;
    if (!surface) continue;
    const reading = token.reading ? toHiragana(token.reading) : "";
    if (containsKanji(surface) && reading && reading !== surface) {
      segments.push({ kind: "ruby", text: surface, reading });
      annotatable = true;
    } else {
      segments.push({ kind: "text", text: surface });
    }
  }

  return annotatable ? segments : null;
}
