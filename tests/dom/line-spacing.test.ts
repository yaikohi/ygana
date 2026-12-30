import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "src/styles/content.css"), "utf-8");

describe("furigana line spacing CSS", () => {
  it("keeps Ygana ruby and readings in native ruby flow", () => {
    const rubyRule = css.match(/(?:^|\n)ruby\.ygana-ruby\s*\{([^}]*)\}/)?.[1] ?? "";
    const rtRule = css.match(/(?:^|\n)ruby\.ygana-ruby rt\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(rubyRule).toMatch(/display:\s*ruby\s*!important/);
    expect(rubyRule).toMatch(/ruby-position:\s*over\s*!important/);
    expect(rubyRule).toMatch(/position:\s*static\s*!important/);
    expect(rtRule).toMatch(/display:\s*ruby-text\s*!important/);
    expect(rtRule).toMatch(/position:\s*static\s*!important/);
    expect(rtRule).toMatch(/inset:\s*auto\s*!important/);
    expect(rtRule).toMatch(/margin:\s*0 0 0\.32em\s*!important/);
    expect(rtRule).toMatch(/transform:\s*none\s*!important/);
    expect(rtRule).toMatch(/padding:\s*0 0\.22em\s*!important/);
    expect(rtRule).toMatch(/border-radius:\s*3px/);
    expect(rtRule).toMatch(/font-size:\s*0\.62em\s*!important/);
    expect(rtRule).toMatch(/font-weight:\s*600\s*!important/);
    expect(rtRule).toMatch(/line-height:\s*1\s*!important/);
    expect(rtRule).toMatch(/white-space:\s*nowrap\s*!important/);
    expect(rtRule).toMatch(/background:\s*var\(--ygana-furigana-background,\s*#fff\)\s*!important/);
    expect(rtRule).toMatch(/color:\s*var\(--ygana-furigana-color,\s*#0052a3\)\s*!important/);
    expect(rtRule).not.toMatch(/position:\s*absolute/);
    expect(rtRule).not.toMatch(/(?:^|;)\s*(?:left|bottom)\s*:/);
  });

  it("hides hover-only readings without removing their space", () => {
    expect(css).toMatch(/html\.ygana-hover-only ruby\.ygana-ruby rt\s*\{[^}]*visibility:\s*hidden/);
    expect(css).not.toMatch(/html\.ygana-hover-only ruby\.ygana-ruby[^{]*\{[^}]*display:\s*none/);
  });

  it("underlines hovered and focused words with a dotted underline", () => {
    expect(css).toMatch(
      /ruby\.ygana-ruby:hover,\s*ruby\.ygana-ruby:focus\s*\{[^}]*text-decoration:\s*underline/,
    );
    expect(css).toMatch(
      /ruby\.ygana-ruby:hover,\s*ruby\.ygana-ruby:focus\s*\{[^}]*text-decoration-style:\s*dotted/,
    );
    expect(css).toMatch(
      /ruby\.ygana-ruby:hover,\s*ruby\.ygana-ruby:focus\s*\{[^}]*text-underline-offset:/,
    );
  });
});
