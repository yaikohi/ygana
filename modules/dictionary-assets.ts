export const dictionaryAssetFiles = [
  "kanjidic2.json.gz",
  "KANJIDIC2-NOTICE.md",
  "jmdict.json.gz",
  "JMDICT-NOTICE.md",
] as const;

export const dictionaryAssetPaths = dictionaryAssetFiles.map((name) => `data/${name}`);

export const webAccessibleDictionaryAssetFiles = ["kanjidic2.json.gz", "jmdict.json.gz"] as const;

export const webAccessibleDictionaryAssetPaths = webAccessibleDictionaryAssetFiles.map(
  (name) => `data/${name}`,
);
