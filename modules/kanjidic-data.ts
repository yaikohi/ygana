import path from "node:path";
import { defineWxtModule } from "wxt/modules";

const files = [
  "kanjidic2.json.gz",
  "KANJIDIC2-NOTICE.md",
  "jmdict.json.gz",
  "JMDICT-NOTICE.md",
];

export default defineWxtModule({
  name: "kanjidic-data",
  setup(wxt) {
    const dataDir = path.join(wxt.config.root, "data");

    wxt.hook("prepare:publicPaths", (_wxt, paths) => {
      for (const name of files) paths.push(`data/${name}`);
    });

    wxt.hook("build:publicAssets", (_wxt, assets) => {
      for (const name of files) {
        assets.push({
          absoluteSrc: path.join(dataDir, name),
          relativeDest: `data/${name}`,
        });
      }
    });
  },
});
