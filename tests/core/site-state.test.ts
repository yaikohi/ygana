import { describe, expect, it } from "vitest";
import {
  SITE_STATE_MESSAGE,
  actionTitleFor,
  badgeTextFor,
  hostnameFromUrl,
  isSiteEnabled,
  isSiteStateMessage,
  parseSiteOverrides,
  withSiteEnabled,
} from "../../src/core/site-state";

describe("site state", () => {
  it("enables sites by default when there is no override", () => {
    expect(isSiteEnabled({}, "github.com")).toBe(true);
  });

  it("isolates overrides by exact hostname", () => {
    const overrides = withSiteEnabled({}, "github.com", false);
    expect(isSiteEnabled(overrides, "github.com")).toBe(false);
    expect(isSiteEnabled(overrides, "gist.github.com")).toBe(true);
    expect(isSiteEnabled(overrides, "www.github.com")).toBe(true);
  });

  it("stores explicit enabled overrides without mutating the input", () => {
    const initial = { "github.com": false };
    const overrides = withSiteEnabled(initial, "gist.github.com", true);
    expect(overrides).toEqual({ "github.com": false, "gist.github.com": true });
    expect(initial).toEqual({ "github.com": false });
  });

  it("parses persisted values defensively", () => {
    expect(parseSiteOverrides(undefined)).toEqual({});
    expect(parseSiteOverrides(["bad"])).toEqual({});
    expect(
      parseSiteOverrides({ "github.com": false, "gist.github.com": "yes", other: true }),
    ).toEqual({
      "github.com": false,
      other: true,
    });
  });

  it("extracts exact hostnames from http and https tab urls", () => {
    expect(hostnameFromUrl("https://gist.github.com/user/repo")).toBe("gist.github.com");
    expect(hostnameFromUrl("https://github.com/user/repo")).toBe("github.com");
    expect(hostnameFromUrl("http://localhost:8765/test.html")).toBe("localhost");
    expect(hostnameFromUrl("http://127.0.0.1:8765/test.html")).toBe("127.0.0.1");
    expect(hostnameFromUrl("about:blank")).toBeNull();
    expect(hostnameFromUrl("not a url")).toBeNull();
    expect(hostnameFromUrl(undefined)).toBeNull();
  });

  it("formats action badge and title for both states", () => {
    expect(badgeTextFor(true)).toBe("ON");
    expect(badgeTextFor(false)).toBe("OFF");
    expect(actionTitleFor("github.com", true)).toContain("github.com");
    expect(actionTitleFor("github.com", true)).toContain("ON");
    expect(actionTitleFor("github.com", false)).toContain("OFF");
  });

  it("validates toggle messages", () => {
    expect(
      isSiteStateMessage({ type: SITE_STATE_MESSAGE, hostname: "github.com", enabled: false }),
    ).toBe(true);
    expect(isSiteStateMessage({ type: "other", hostname: "github.com", enabled: false })).toBe(
      false,
    );
    expect(isSiteStateMessage(null)).toBe(false);
  });
});
