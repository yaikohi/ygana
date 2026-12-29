import { parseKanjiDictionary, type KanjiDictionary } from "../core/dictionary";

export async function loadKanjiDictionary(url: string): Promise<KanjiDictionary> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load kanji dictionary (${response.status})`);
  }
  if (!response.body) {
    throw new Error("Kanji dictionary response has no body");
  }
  const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
  const text = await new Response(stream).text();
  return parseKanjiDictionary(JSON.parse(text) as unknown);
}
