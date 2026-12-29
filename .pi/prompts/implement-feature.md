---
description: Implement a feature spec with tests, docs, and verification
argument-hint: <spec path>
---

Implement the feature spec at `$@`.

Read `AGENTS.md`, the spec, and the relevant `PLAN.md` phase first. Set the spec status to `doing`.

Plan before editing and keep the smallest change that satisfies the acceptance criteria. Write failing tests first where practical. Respect the architecture and DOM invariants in `AGENTS.md`.

Before calling done:

- run `npm run check`; for DOM or rendering changes also perform the manual Firefox check in `AGENTS.md`
- verify each acceptance criterion explicitly
- update the named `docs/` location(s), or confirm the docs impact is `none`
- set the spec status to `done` and tick/link the `PLAN.md` item

Report changed files, acceptance-criterion verification, and any manual checks you could not perform. Do not commit unless asked.
