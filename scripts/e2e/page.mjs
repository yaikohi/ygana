import { isDeepStrictEqual } from "node:util";
import { delay } from "../marionette.mjs";

export function pageStateScript(selector) {
  return `
    const root = document.querySelector(${JSON.stringify(selector)});
    if (!root) return null;
    const pairs = [...root.querySelectorAll("ruby.ygana-ruby")].map((ruby) => [
      [...ruby.childNodes]
        .filter((node) => node.nodeName !== "RT")
        .map((node) => node.textContent)
        .join(""),
      ruby.querySelector("rt")?.textContent ?? "",
    ]);
    const clone = root.cloneNode(true);
    clone.querySelectorAll("rt").forEach((rt) => rt.remove());
    const firstRuby = root.querySelector("ruby.ygana-ruby");
    const firstRt = firstRuby?.querySelector("rt");
    return {
      pairs,
      baseText: clone.textContent,
      textContent: root.textContent,
      rubyCount: root.querySelectorAll("ruby.ygana-ruby").length,
      nestedRubyCount: root.querySelectorAll("ruby ruby").length,
      rubyDisplay: firstRuby ? getComputedStyle(firstRuby).display : null,
      rubyPosition: firstRuby ? getComputedStyle(firstRuby).rubyPosition : null,
      rtDisplay: firstRt ? getComputedStyle(firstRt).display : null,
      rtPosition: firstRt ? getComputedStyle(firstRt).position : null,
      rtMarginBottom: firstRt ? getComputedStyle(firstRt).marginBottom : null,
      rtPaddingLeft: firstRt ? getComputedStyle(firstRt).paddingLeft : null,
      rtBorderRadius: firstRt ? getComputedStyle(firstRt).borderRadius : null,
      rtFontSize: firstRt ? getComputedStyle(firstRt).fontSize : null,
      rtFontWeight: firstRt ? getComputedStyle(firstRt).fontWeight : null,
      rtColor: firstRt ? getComputedStyle(firstRt).color : null,
      rtBackground: firstRt ? getComputedStyle(firstRt).backgroundColor : null,
      rtWhiteSpace: firstRt ? getComputedStyle(firstRt).whiteSpace : null,
      html: root.innerHTML,
    };
  `;
}

export function definePageHelpers(client) {
  return {
    async waitFor(label, script, predicate, timeout = 15000) {
      const deadline = Date.now() + timeout;
      let last;
      let lastError;
      while (Date.now() < deadline) {
        try {
          last = await client.execute(script);
          if (predicate(last)) return last;
        } catch (error) {
          lastError = error;
        }
        await delay(100);
      }
      const detail = lastError ? lastError.message : JSON.stringify(last ?? null);
      throw new Error(`Timed out waiting for ${label}. Last value: ${detail}`);
    },
    waitForState(label, selector, expectedPairs, timeout = 15000) {
      return this.waitFor(
        label,
        pageStateScript(selector),
        (state) => state !== null && isDeepStrictEqual(state.pairs, expectedPairs),
        timeout,
      );
    },
  };
}

export async function readFixtureData(client) {
  const fixture = await client.execute(`
    const element = document.getElementById("fixture-data");
    return element ? JSON.parse(element.textContent) : null;
  `);
  if (!fixture) throw new Error("Fixture data is missing from the test page");
  return fixture;
}
