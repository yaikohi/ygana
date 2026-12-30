import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = process.argv[2];
if (!sourcePath) {
  console.error("Usage: node scripts/build-jmdict-data.mjs <JMdict_e.gz|JMdict_e.xml>");
  process.exit(1);
}

const source = readFileSync(sourcePath);
const xml = (sourcePath.endsWith(".gz") ? gunzipSync(source) : source).toString("utf8");
const KANJI = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3005]/;
const PRIORITIES = new Set(["news1", "news2", "ichi1", "ichi2", "spec1", "spec2", "gai1", "gai2"]);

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

function collectUnique(target, values, limit) {
  for (const value of values) {
    const trimmed = decodeXml(value).trim();
    if (trimmed && !target.includes(trimmed)) {
      target.push(trimmed);
      if (target.length >= limit) return;
    }
  }
}

const entries = {};
for (const match of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
  const block = match[1];
  const surfaces = [];
  for (const surface of block.matchAll(/<keb>([\s\S]*?)<\/keb>/g)) {
    collectUnique(surfaces, [surface[1]], 12);
  }
  const kanjiSurfaces = surfaces.filter((surface) => KANJI.test(surface));
  if (kanjiSurfaces.length === 0) continue;

  const priorities = [];
  for (const priority of block.matchAll(/<(?:ke_pri|re_pri)>([\s\S]*?)<\/(?:ke_pri|re_pri)>/g)) {
    priorities.push(decodeXml(priority[1]).trim());
  }
  if (!priorities.some((priority) => PRIORITIES.has(priority) || priority.startsWith("nf")))
    continue;

  const readings = [];
  for (const reading of block.matchAll(/<reb>([\s\S]*?)<\/reb>/g)) {
    collectUnique(readings, [reading[1]], 4);
  }
  const meanings = [];
  for (const gloss of block.matchAll(/<gloss(\s[^>]*)?>([\s\S]*?)<\/gloss>/g)) {
    const lang = /\bxml:lang="([^"]*)"/.exec(gloss[1] ?? "")?.[1];
    if (lang && lang !== "eng") continue;
    collectUnique(meanings, [gloss[2]], 4);
    if (meanings.length >= 4) break;
  }
  if (readings.length === 0 && meanings.length === 0) continue;

  const entry = { readings, meanings };
  for (const surface of kanjiSurfaces) {
    if (!(surface in entries)) entries[surface] = entry;
  }
}

const payload = Buffer.from(`${JSON.stringify(entries)}\n`, "utf8");
const compressed = gzipSync(payload, { level: 9 });
const outputPath = path.join(repoRoot, "data", "jmdict.json.gz");
writeFileSync(outputPath, compressed);
console.log(
  `Wrote ${path.relative(repoRoot, outputPath)}: ${Object.keys(entries).length} entries, ${payload.length} bytes JSON, ${compressed.length} bytes gzipped`,
);
