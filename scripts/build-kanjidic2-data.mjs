import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = process.argv[2];
if (!sourcePath) {
  console.error("Usage: node scripts/build-kanjidic2-data.mjs <kanjidic2.xml.gz|kanjidic2.xml>");
  process.exit(1);
}

const source = readFileSync(sourcePath);
const xml = (sourcePath.endsWith(".gz") ? gunzipSync(source) : source).toString("utf8");

function decodeXml(text) {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_match, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_match, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, "&");
}

function collectUnique(target, values) {
  for (const value of values) {
    const trimmed = decodeXml(value).trim();
    if (trimmed && !target.includes(trimmed)) target.push(trimmed);
  }
}

const entries = {};
for (const match of xml.matchAll(/<character>([\s\S]*?)<\/character>/g)) {
  const block = match[1];
  const literalMatch = /<literal>([\s\S]*?)<\/literal>/.exec(block);
  if (!literalMatch) continue;
  const kanji = decodeXml(literalMatch[1]).trim();
  if (!kanji) continue;

  const on = [];
  const kun = [];
  const meanings = [];
  for (const reading of block.matchAll(/<reading r_type="(ja_on|ja_kun)">([\s\S]*?)<\/reading>/g)) {
    collectUnique(reading[1] === "ja_on" ? on : kun, [reading[2]]);
  }
  for (const meaning of block.matchAll(/<meaning(?: m_lang="([^"]*)")?>([\s\S]*?)<\/meaning>/g)) {
    const lang = meaning[1];
    if (lang && lang !== "en") continue;
    collectUnique(meanings, [meaning[2]]);
    if (meanings.length >= 4) break;
  }

  if (on.length === 0 && kun.length === 0 && meanings.length === 0) continue;
  entries[kanji] = { on, kun, meanings };
}

const payload = Buffer.from(`${JSON.stringify(entries)}\n`, "utf8");
const compressed = gzipSync(payload, { level: 9 });
const outputPath = path.join(repoRoot, "data", "kanjidic2.json.gz");
writeFileSync(outputPath, compressed);
console.log(
  `Wrote ${path.relative(repoRoot, outputPath)}: ${Object.keys(entries).length} entries, ${payload.length} bytes JSON, ${compressed.length} bytes gzipped`,
);
