import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const version = pkg.version;
const semver = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

if (typeof version !== "string" || !semver.test(version)) {
  console.error(`Invalid package.json version: ${String(version)}`);
  process.exit(1);
}

const explicitTag = process.argv[2] || process.env.TAG || "";
const gitTag =
  process.env.GITHUB_REF_TYPE === "tag" ? process.env.GITHUB_REF_NAME : "";
const tag = explicitTag || gitTag;
if (tag && tag !== `v${version}`) {
  console.error(`Release tag ${tag} does not match package version v${version}`);
  process.exit(1);
}

const changelogPath = join(root, "CHANGELOG.md");
if (!existsSync(changelogPath)) {
  console.error("CHANGELOG.md is missing");
  process.exit(1);
}

const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const heading = new RegExp(`^##\\s+v?${escaped}(?:\\s|$)`, "m");
const changelog = readFileSync(changelogPath, "utf8");
if (!heading.test(changelog)) {
  console.error(`CHANGELOG.md has no section for ${version}`);
  process.exit(1);
}

console.log(`Release validation passed for v${version}${tag ? ` (tag ${tag})` : ""}`);
