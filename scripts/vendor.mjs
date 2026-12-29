import { cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "node_modules", "kuromoji");
const dest = path.join(root, "extension", "vendor");

await rm(dest, { recursive: true, force: true });
await mkdir(path.join(dest, "dict"), { recursive: true });
await cp(path.join(src, "build", "kuromoji.js"), path.join(dest, "kuromoji.js"));
await cp(path.join(src, "dict"), path.join(dest, "dict"), { recursive: true });
console.log("Vendored kuromoji into extension/vendor");
