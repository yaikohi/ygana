import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const root = process.cwd();
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const version = pkg.version;
const semver = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

if (typeof version !== "string" || !semver.test(version)) {
  console.error(`Invalid package.json version: ${String(version)}`);
  process.exit(1);
}

const outputDir = join(root, ".output");
const extensionZip = join(outputDir, `ygana-firefox-${version}-firefox.zip`);
const sourcesZip = join(outputDir, `ygana-firefox-${version}-sources.zip`);
const signedXpi = join(outputDir, `ygana-firefox-${version}-firefox.xpi`);

for (const file of [extensionZip, sourcesZip]) {
  if (!existsSync(file)) {
    console.error(`Missing artifact: ${file}. Run task package first.`);
    process.exit(1);
  }
}

function unzipEntry(zipPath, entry) {
  try {
    return execFileSync("unzip", ["-p", zipPath, entry], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    console.error(`Could not read ${entry} from ${zipPath}. Is unzip installed?`);
    process.exit(1);
  }
}

function unzipBuffer(zipPath, entry) {
  try {
    return execFileSync("unzip", ["-p", zipPath, entry], {
      encoding: "buffer",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    console.error(`Could not read ${entry} from ${zipPath}. Is unzip installed?`);
    process.exit(1);
  }
}

function unzipList(zipPath) {
  return execFileSync("unzip", ["-Z1", zipPath], {
    encoding: "utf8",
  })
    .trim()
    .split("\n")
    .filter(Boolean);
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

const manifest = JSON.parse(unzipEntry(extensionZip, "manifest.json"));
if (manifest.manifest_version !== 3) fail("manifest.json is not Manifest V3");
if (manifest.name !== "Ygana") fail(`Unexpected manifest name: ${manifest.name}`);
if (manifest.version !== version) {
  fail(`Manifest version ${manifest.version} does not match package version ${version}`);
}
if (manifest.browser_specific_settings?.gecko?.id !== "ygana@ygana.local") {
  fail("Unexpected Gecko extension id in manifest.json");
}

const extensionEntries = new Set(unzipList(extensionZip));
for (const required of [
  "manifest.json",
  "background.js",
  "content-scripts/content.js",
  "content-scripts/content.css",
  "options.html",
  "dict/base.dat.gz",
  "data/kanjidic2.json.gz",
  "data/KANJIDIC2-NOTICE.md",
  "data/jmdict.json.gz",
  "data/JMDICT-NOTICE.md",
]) {
  if (!extensionEntries.has(required)) fail(`Extension zip is missing ${required}`);
}

const dictionaryPayload = unzipBuffer(extensionZip, "data/kanjidic2.json.gz");
const dictionaryBudget = 2 * 1024 * 1024;
if (dictionaryPayload.length === 0) fail("Bundled kanji dictionary payload is empty");
if (dictionaryPayload.length > dictionaryBudget) {
  fail(
    `Bundled kanji dictionary payload is ${dictionaryPayload.length} bytes, exceeding the ${dictionaryBudget} byte budget`,
  );
}
const dictionaryNotice = unzipEntry(extensionZip, "data/KANJIDIC2-NOTICE.md");
for (const required of ["KANJIDIC2", "EDRDG", "CC BY-SA 4.0"]) {
  if (!dictionaryNotice.includes(required)) {
    fail(`Dictionary notice is missing ${required}`);
  }
}
const wordPayload = unzipBuffer(extensionZip, "data/jmdict.json.gz");
if (wordPayload.length === 0) fail("Bundled word dictionary payload is empty");
if (wordPayload.length > dictionaryBudget) {
  fail(
    `Bundled word dictionary payload is ${wordPayload.length} bytes, exceeding the ${dictionaryBudget} byte budget`,
  );
}
const wordNotice = unzipEntry(extensionZip, "data/JMDICT-NOTICE.md");
for (const required of ["JMdict", "EDRDG", "CC BY-SA 4.0"]) {
  if (!wordNotice.includes(required)) {
    fail(`Word dictionary notice is missing ${required}`);
  }
}

const sourceManifest = JSON.parse(unzipEntry(sourcesZip, "package.json"));
if (sourceManifest.version !== version) {
  fail(`Sources package.json version ${sourceManifest.version} does not match ${version}`);
}

const sourceEntries = new Set(unzipList(sourcesZip));
for (const required of ["package.json", "LICENSE", "AGENTS.md", "src/entrypoints/content.ts"]) {
  if (!sourceEntries.has(required)) fail(`Sources zip is missing ${required}`);
}

const checksumFiles = [extensionZip, sourcesZip];
if (existsSync(signedXpi)) checksumFiles.push(signedXpi);

const checksumLines = checksumFiles.map((file) => {
  const hash = createHash("sha256").update(readFileSync(file)).digest("hex");
  return `${hash}  ${basename(file)}`;
});
const checksumPath = join(outputDir, "SHA256SUMS");
writeFileSync(checksumPath, `${checksumLines.join("\n")}\n`);

console.log(`Verified ${basename(extensionZip)} (manifest version ${manifest.version})`);
console.log(
  `Verified bundled kanji dictionary payload (${dictionaryPayload.length} bytes; budget ${dictionaryBudget} bytes)`,
);
console.log(
  `Verified bundled word dictionary payload (${wordPayload.length} bytes; budget ${dictionaryBudget} bytes)`,
);
console.log(`Verified ${basename(sourcesZip)}`);
if (existsSync(signedXpi)) console.log(`Included ${basename(signedXpi)} in checksums`);
console.log(`Wrote ${checksumPath}`);
for (const line of checksumLines) console.log(line);
