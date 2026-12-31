import { beforeEach, describe, expect, it } from "vitest";
import { REVEAL_ALL_CLASS, applyRevealAll, isEditableTarget } from "../../src/dom/reveal-all";

describe("temporary reveal-all", () => {
  beforeEach(() => {
    document.documentElement.className = "";
    document.body.innerHTML = "";
  });

  it("toggles the root reveal class", () => {
    applyRevealAll(document, true);
    expect(document.documentElement.classList.contains(REVEAL_ALL_CLASS)).toBe(true);
    applyRevealAll(document, false);
    expect(document.documentElement.classList.contains(REVEAL_ALL_CLASS)).toBe(false);
  });

  it("treats text inputs, editable content, and their children as editable targets", () => {
    document.body.innerHTML = `
      <input id="input" />
      <textarea id="textarea"></textarea>
      <select id="select"></select>
      <div id="editable" contenteditable="true"><span id="child">text</span></div>
      <p id="plain">text</p>
    `;
    const byId = (id: string) => document.getElementById(id);

    expect(isEditableTarget(byId("input"))).toBe(true);
    expect(isEditableTarget(byId("textarea"))).toBe(true);
    expect(isEditableTarget(byId("select"))).toBe(true);
    expect(isEditableTarget(byId("child"))).toBe(true);
    expect(isEditableTarget(byId("plain"))).toBe(false);
    expect(isEditableTarget(document)).toBe(false);
  });

  it("styles revealed readings under hover-only mode", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const css = readFileSync(resolve(process.cwd(), "src/styles/content.css"), "utf-8");
    expect(css).toContain("html.ygana-hover-only.ygana-reveal-all ruby.ygana-ruby rt");
  });
});
