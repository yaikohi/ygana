import { describe, expect, it } from "vitest";
import { join } from "../../src/shims/path";

describe("path shim", () => {
  it("joins dictionary paths without collapsing URL schemes", () => {
    expect(join("moz-extension://uuid/dict/", "base.dat.gz")).toBe(
      "moz-extension://uuid/dict/base.dat.gz",
    );
  });

  it("handles leading, trailing, and empty segments", () => {
    expect(join("/a/b/", "c")).toBe("/a/b/c");
    expect(join("/a/b/", "/c/")).toBe("/a/b/c");
    expect(join("/a/", "", "b")).toBe("/a/b");
    expect(join()).toBe("");
  });
});
