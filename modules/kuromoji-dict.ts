import { createRequire } from "node:module";
import path from "node:path";
import { readdir } from "node:fs/promises";
import { defineWxtModule } from "wxt/modules";

const require = createRequire(import.meta.url);

export default defineWxtModule({
  name: "kuromoji-dict",
  async setup(wxt) {
    const kuromojiEntry = require.resolve("kuromoji");
    const dictDir = path.resolve(path.dirname(kuromojiEntry), "..", "dict");
    const entries = (await readdir(dictDir)).filter((name) => name.endsWith(".dat.gz"));

    wxt.hook("prepare:publicPaths", (_wxt, paths) => {
      for (const name of entries) paths.push(`dict/${name}`);
    });

    wxt.hook("build:publicAssets", (_wxt, files) => {
      for (const name of entries) {
        files.push({
          absoluteSrc: path.join(dictDir, name),
          relativeDest: `dict/${name}`,
        });
      }
    });
  },
});
