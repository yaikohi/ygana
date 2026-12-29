import { describe, expect, it } from "vitest";
import {
  dictionaryAssetFiles,
  dictionaryAssetPaths,
  webAccessibleDictionaryAssetFiles,
  webAccessibleDictionaryAssetPaths,
} from "../../modules/dictionary-assets";

describe("dictionary assets", () => {
  it("copies payloads and notices but exposes only runtime payloads", () => {
    expect(dictionaryAssetFiles).toEqual([
      "kanjidic2.json.gz",
      "KANJIDIC2-NOTICE.md",
      "jmdict.json.gz",
      "JMDICT-NOTICE.md",
    ]);
    expect(dictionaryAssetPaths).toEqual([
      "data/kanjidic2.json.gz",
      "data/KANJIDIC2-NOTICE.md",
      "data/jmdict.json.gz",
      "data/JMDICT-NOTICE.md",
    ]);
    expect(webAccessibleDictionaryAssetFiles).toEqual(["kanjidic2.json.gz", "jmdict.json.gz"]);
    expect(webAccessibleDictionaryAssetPaths).toEqual([
      "data/kanjidic2.json.gz",
      "data/jmdict.json.gz",
    ]);
  });
});
