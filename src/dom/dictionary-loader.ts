import {
  parseKanjiDictionary,
  parseWordDictionary,
  type KanjiDictionary,
  type WordDictionary,
} from "../core/dictionary";

async function loadGzipJson(url: string, label: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load ${label} (${response.status})`);
  }
  if (!response.body) {
    throw new Error(`${label} response has no body`);
  }
  const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
  const text = await new Response(stream).text();
  return JSON.parse(text) as unknown;
}

export async function loadKanjiDictionary(url: string): Promise<KanjiDictionary> {
  return parseKanjiDictionary(await loadGzipJson(url, "kanji dictionary"));
}

export async function loadWordDictionary(url: string): Promise<WordDictionary> {
  return parseWordDictionary(await loadGzipJson(url, "word dictionary"));
}
