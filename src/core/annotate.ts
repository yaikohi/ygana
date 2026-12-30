import type { ReadingScript } from "./appearance";
import { containsKanji, toHiragana, toKatakana } from "./kanji";

export interface Token {
  surface_form: string;
  reading?: string | undefined;
  basic_form?: string | undefined;
}

export type Segment =
  | { kind: "text"; text: string }
  | { kind: "ruby"; text: string; reading: string; word?: string };

export function planTextRun(
  texts: readonly string[],
  tokens: readonly Token[],
  readingScript: ReadingScript = "hiragana",
): (Segment[] | null)[] {
  const joined = texts.join("");
  if (tokens.map((token) => token.surface_form).join("") !== joined) {
    return texts.map(() => null);
  }

  const results = texts.map(() => ({ segments: [] as Segment[], annotatable: false }));
  const ranges: { start: number; end: number }[] = [];
  let offset = 0;
  for (const text of texts) {
    ranges.push({ start: offset, end: offset + text.length });
    offset += text.length;
  }

  let cursor = 0;
  let firstNode = 0;

  for (const token of tokens) {
    const surface = token.surface_form;
    if (!surface) continue;
    const start = cursor;
    const end = start + surface.length;
    cursor = end;

    while (firstNode < ranges.length && ranges[firstNode]!.end <= start) firstNode++;

    for (let i = firstNode; i < ranges.length; i++) {
      const range = ranges[i]!;
      if (range.start >= end) break;
      if (start >= range.start && end <= range.end) {
        const reading = token.reading
          ? readingScript === "katakana"
            ? toKatakana(token.reading)
            : toHiragana(token.reading)
          : "";
        if (containsKanji(surface) && reading && reading !== surface) {
          const word =
            token.basic_form &&
            token.basic_form !== "*" &&
            token.basic_form !== surface &&
            token.basic_form !== reading
              ? token.basic_form
              : undefined;
          results[i]!.segments.push(
            word
              ? { kind: "ruby", text: surface, reading, word }
              : { kind: "ruby", text: surface, reading },
          );
          results[i]!.annotatable = true;
        } else {
          results[i]!.segments.push({ kind: "text", text: surface });
        }
      } else {
        const overlapStart = Math.max(start, range.start);
        const overlapEnd = Math.min(end, range.end);
        results[i]!.segments.push({
          kind: "text",
          text: surface.slice(overlapStart - start, overlapEnd - start),
        });
      }
    }
  }

  return results.map((result) => (result.annotatable ? result.segments : null));
}
