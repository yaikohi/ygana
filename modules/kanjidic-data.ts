import path from "node:path";
import { defineWxtModule } from "wxt/modules";
import { dictionaryAssetFiles } from "./dictionary-assets";

export default defineWxtModule({
  name: "kanjidic-data",
  setup(wxt) {
    const dataDir = path.join(wxt.config.root, "data");

    wxt.hook("prepare:publicPaths", (_wxt, paths) => {
      for (const name of dictionaryAssetFiles) paths.push(`data/${name}`);
    });

    wxt.hook("build:publicAssets", (_wxt, assets) => {
      for (const name of dictionaryAssetFiles) {
        assets.push({
          absoluteSrc: path.join(dataDir, name),
          relativeDest: `data/${name}`,
        });
      }
    });
  },
});
