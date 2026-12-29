import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
const outputDir = join(root, ".output");
const extensionZip = join(outputDir, `ygana-firefox-${version}-firefox.zip`);
const sourcesZip = join(outputDir, `ygana-firefox-${version}-sources.zip`);
const sourceDir = join(outputDir, "firefox-mv3");

if (!existsSync(extensionZip) || !existsSync(sourcesZip) || !existsSync(sourceDir)) {
  console.error("Missing Firefox build artifacts. Run task package first.");
  process.exit(1);
}

if (!process.env.WEB_EXT_API_KEY || !process.env.WEB_EXT_API_SECRET) {
  console.error(
    "AMO signing requires WEB_EXT_API_KEY and WEB_EXT_API_SECRET environment variables.",
  );
  process.exit(1);
}

const artifactsDir = join(outputDir, "signed");
rmSync(artifactsDir, { recursive: true, force: true });
mkdirSync(artifactsDir, { recursive: true });

const webExt = join(root, "node_modules", ".bin", "web-ext");
execFileSync(
  webExt,
  [
    "sign",
    "--channel",
    "unlisted",
    "--source-dir",
    sourceDir,
    "--artifacts-dir",
    artifactsDir,
    "--upload-source-code",
    sourcesZip,
    "--no-input",
  ],
  {
    cwd: root,
    env: process.env,
    stdio: "inherit",
  },
);

const signedFiles = readdirSync(artifactsDir).filter((file) => file.endsWith(".xpi"));
if (signedFiles.length !== 1) {
  console.error(
    `Expected one signed .xpi in ${artifactsDir}, found ${signedFiles.length}`,
  );
  process.exit(1);
}

const target = join(outputDir, `ygana-firefox-${version}-firefox.xpi`);
copyFileSync(join(artifactsDir, signedFiles[0]), target);
console.log(`Signed extension written to ${target}`);
