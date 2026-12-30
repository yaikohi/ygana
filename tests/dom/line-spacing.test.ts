import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "src/styles/content.css"), "utf-8");

describe("furigana line spacing CSS", () => {
  it("keeps Ygana ruby and readings in native ruby flow", () => {
    const rubyRule = css.match(/(?:^|\n)ruby\.ygana-ruby\s*\{([^}]*)\}/)?.[1] ?? "";
    const rtRule = css.match(/(?:^|\n)ruby\.ygana-ruby rt\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(rubyRule).toMatch(/display:\s*ruby/);
    expect(rtRule).toMatch(/position:\s*static/);
    expect(rtRule).not.toMatch(/position:\s*absolute/);
    expect(rtRule).not.toMatch(/(?:^|;)\s*(?:left|bottom|transform)\s*:/);
  });

  it("hides hover-only readings without removing their space", () => {
    expect(css).toMatch(
      /html\.ygana-hover-only ruby\.ygana-ruby rt\s*\{[^}]*visibility:\s*hidden/,
    );
    expect(css).not.toMatch(
      /html\.ygana-hover-only ruby\.ygana-ruby[^{]*\{[^}]*display:\s*none/,
    );
  });
});
