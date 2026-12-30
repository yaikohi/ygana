import { describe, expect, it } from "vitest";
import { findManifestErrors } from "../../scripts/manifest-verifier.mjs";

const validManifest = {
  manifest_version: 3,
  name: "Ygana",
  version: "0.1.0",
  permissions: ["storage", "tabs"],
  browser_specific_settings: {
    gecko: {
      id: "ygana@ygana.local",
      strict_min_version: "142.0",
      data_collection_permissions: { required: ["none"] },
    },
  },
  background: { scripts: ["background.js"] },
  action: { default_popup: "popup.html" },
  options_ui: { page: "options.html", open_in_tab: true },
  content_scripts: [
    {
      matches: ["<all_urls>"],
      run_at: "document_idle",
      js: ["content-scripts/content.js"],
      css: ["content-scripts/content.css"],
    },
  ],
  web_accessible_resources: [
    {
      resources: ["dict/*", "data/kanjidic2.json.gz", "data/jmdict.json.gz"],
      matches: ["<all_urls>"],
    },
  ],
};

const validChromeManifest = {
  manifest_version: 3,
  name: "Ygana",
  version: "0.1.0",
  permissions: ["storage", "tabs"],
  background: { service_worker: "background.js" },
  action: { default_popup: "popup.html" },
  options_ui: { page: "options.html", open_in_tab: true },
  content_scripts: [
    {
      matches: ["<all_urls>"],
      run_at: "document_idle",
      js: ["content-scripts/content.js"],
      css: ["content-scripts/content.css"],
    },
  ],
  web_accessible_resources: [
    {
      resources: ["dict/*", "data/kanjidic2.json.gz", "data/jmdict.json.gz"],
      matches: ["<all_urls>"],
    },
  ],
};

describe("manifest verifier", () => {
  it("accepts the expected Firefox manifest", () => {
    expect(findManifestErrors(validManifest, "0.1.0")).toEqual([]);
  });

  it("rejects manifest invariants drift", () => {
    const invalid = structuredClone(validManifest);
    invalid.version = "0.2.0";
    invalid.permissions = ["storage"];
    invalid.browser_specific_settings.gecko.strict_min_version = "140.0";
    invalid.browser_specific_settings.gecko.data_collection_permissions.required = ["none", "tabs"];
    invalid.options_ui.open_in_tab = false;
    invalid.action.default_popup = "options.html";
    invalid.content_scripts[0]!.run_at = "document_end";
    const errors = findManifestErrors(invalid, "0.1.0");
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining("Manifest version 0.2.0"),
        expect.stringContaining("permissions"),
        expect.stringContaining("strict_min_version"),
        expect.stringContaining("data_collection_permissions"),
        expect.stringContaining("open_in_tab"),
        expect.stringContaining("default_popup"),
        expect.stringContaining("content script"),
      ]),
    );
  });

  it("accepts the expected Chrome manifest", () => {
    expect(findManifestErrors(validChromeManifest, "0.1.0", "chrome")).toEqual([]);
  });

  it("rejects Gecko fields and non-service-worker background in Chrome", () => {
    const errors = findManifestErrors(
      {
        ...validChromeManifest,
        browser_specific_settings: validManifest.browser_specific_settings,
        background: { scripts: ["background.js"] },
      },
      "0.1.0",
      "chrome",
    );
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining("browser_specific_settings"),
        expect.stringContaining("service worker"),
        expect.stringContaining("must not contain scripts"),
      ]),
    );
  });

  it("rejects web-accessible notice files and missing runtime assets", () => {
    const invalid = structuredClone(validManifest);
    invalid.web_accessible_resources[0]!.resources = [
      "dict/*",
      "data/kanjidic2.json.gz",
      "data/KANJIDIC2-NOTICE.md",
    ];
    const errors = findManifestErrors(invalid, "0.1.0");
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining("missing data/jmdict.json.gz"),
        expect.stringContaining("must not expose data/KANJIDIC2-NOTICE.md"),
      ]),
    );
  });
});
