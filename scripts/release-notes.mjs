import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = process.cwd();
const version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
const changelogPath = join(root, "CHANGELOG.md");

if (!version) {
  console.error("package.json has no version");
  process.exit(1);
}

const escaped = String(version).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const heading = new RegExp(`^##\\s+v?${escaped}(?:\\s|$)`);
const lines = readFileSync(changelogPath, "utf8").split(/\r?\n/);
const start = lines.findIndex((line) => heading.test(line));

if (start === -1) {
  console.error(`CHANGELOG.md has no section for ${version}`);
  process.exit(1);
}

let end = lines.findIndex((line, index) => index > start && /^##\s+/.test(line));
if (end === -1) end = lines.length;

const notes = `${lines.slice(start, end).join("\n").trim()}\n`;
const outputPath = process.argv[2] || join(root, ".output", "release-notes.md");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, notes);
console.log(outputPath);
