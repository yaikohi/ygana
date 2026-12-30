# 004 — Desktop Chromium equivalence for manual Chrome checks

Status: accepted

## Context

Ygana targets Firefox and desktop Chrome 120+ MV3. Firefox has an automated headless regression (`task e2e`), while Chrome compatibility requires a manual browser check recorded in the feature spec. Some development environments provide desktop Chromium 120+ built from Chromium sources but do not have a branded Google Chrome binary installed. Requiring branded Google Chrome would block manual verification in those environments even though Chromium shares the MV3 extension runtime, APIs, and rendering behavior used by Ygana.

## Options considered

- **Require branded Google Chrome only** — matches the target brand literally, but blocks verification when only Chromium is installed and provides no additional signal for Ygana's manifest, storage, content-script, or UI behavior.
- **Skip the manual browser check** — leaves Chrome-affecting changes unverified against a real Chromium-family browser and contradicts the spec's acceptance criteria.
- **Accept desktop Chromium 120+ as equivalent** — keeps manual verification executable in Chromium-only environments while still requiring a real MV3 browser load and recording exact evidence.

## Decision

For manual Chrome checks required by feature specs, desktop Chromium 120 and later is accepted as equivalent to desktop Google Chrome 120 and later when branded Google Chrome is unavailable. The spec must record the exact browser name and version, date, commands, unpacked and packaged zip loading results, checked features, and console errors. This decision covers verification only; Ygana's documented user support target remains desktop Chrome 120+, and Chrome Web Store publishing or guaranteed support for other Chromium browsers remains out of scope. It does not add browser-automation dependencies or change the manifest, build, or package requirements.

## Consequences

- Developers and reviewers can complete and record the manual Chrome verification with the desktop Chromium 120+ available in the environment, noting the exact version and equivalence decision.
- Chrome-affecting changes still require a real browser load and feature check rather than relying only on build and manifest tests.
- Results obtained in branded Chrome remain valid and can be recorded under the same spec field.
