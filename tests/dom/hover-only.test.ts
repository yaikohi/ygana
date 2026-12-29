import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { HOVER_ONLY_CLASS, applyHoverOnly } from "../../src/dom/hover-only";

describe("hover-only display", () => {
  beforeEach(() => {
    document.documentElement.className = "";
    document.body.innerHTML = "";
  });

  it("toggles the root class while preserving Ygana focusability and site ruby", () => {
    document.body.innerHTML = `
      <p><ruby class="ygana-ruby" tabindex="0">漢字<rt>かんじ</rt></ruby></p>
      <p><ruby class="site-ruby" tabindex="-1">漢字<rt>かんじ</rt></ruby></p>
    `;
    const ygana = document.querySelector<HTMLElement>("ruby.ygana-ruby");
    const site = document.querySelector<HTMLElement>("ruby.site-ruby");
    if (!ygana || !site) throw new Error("missing ruby");

    applyHoverOnly(document, true);
    expect(document.documentElement.classList.contains(HOVER_ONLY_CLASS)).toBe(true);
    expect(ygana.getAttribute("tabindex")).toBe("0");
    expect(site.outerHTML).toBe('<ruby class="site-ruby" tabindex="-1">漢字<rt>かんじ</rt></ruby>');

    applyHoverOnly(document, false);
    expect(document.documentElement.classList.contains(HOVER_ONLY_CLASS)).toBe(false);
    expect(ygana.getAttribute("tabindex")).toBe("0");
    expect(site.outerHTML).toBe('<ruby class="site-ruby" tabindex="-1">漢字<rt>かんじ</rt></ruby>');
  });

  it("styles readings hidden until Ygana ruby is hovered or focused", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles/content.css"), "utf-8");
    expect(css).toContain("html.ygana-hover-only ruby.ygana-ruby rt");
    expect(css).toContain("visibility: hidden");
    expect(css).toContain("html.ygana-hover-only ruby.ygana-ruby:hover rt");
    expect(css).toContain("html.ygana-hover-only ruby.ygana-ruby:focus rt");
    expect(css).toContain("visibility: visible");
  });

  it("stacks readings above neighboring page content", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles/content.css"), "utf-8");
    expect(css).toMatch(/ruby\.ygana-ruby\s*\{[^}]*z-index:\s*1/);
    expect(css).toMatch(/ruby\.ygana-ruby rt\s*\{[^}]*z-index:\s*1/);
    expect(css).toMatch(/ruby\.ygana-ruby rt\s*\{[^}]*background:\s*var\(--ygana-furigana-background/);
  });
});
