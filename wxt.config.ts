import { defineConfig } from "wxt";
import { fileURLToPath } from "node:url";

export default defineConfig({
  srcDir: "src",
  imports: false,
  zip: {
    excludeSources: ["theloop.md"],
  },
  manifestVersion: 3,
  vite: () => ({
    define: {
      global: "globalThis",
    },
    resolve: {
      alias: {
        path: fileURLToPath(new URL("./src/shims/path.ts", import.meta.url)),
      },
    },
  }),
  manifest: {
    name: "Ygana",
    description: "Adds furigana above Japanese kanji on web pages.",
    permissions: ["storage", "tabs"],
    action: {
      default_title: "Ygana",
    },
    browser_specific_settings: {
      gecko: {
        id: "ygana@ygana.local",
        strict_min_version: "142.0",
        data_collection_permissions: {
          required: ["none"],
        },
      },
    },
    web_accessible_resources: [
      {
        resources: [
          "dict/*",
          "data/kanjidic2.json.gz",
          "data/KANJIDIC2-NOTICE.md",
          "data/jmdict.json.gz",
          "data/JMDICT-NOTICE.md",
        ],
        matches: ["<all_urls>"],
      },
    ],
  },
});
