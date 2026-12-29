---
description: Pick the next PLAN item or use an idea/spec, then run the developer-auditor-merge-gate-integration loop
argument-hint: [idea or spec path]
---

Prepare and run the feature team.

Argument: $@

Read `AGENTS.md` and `PLAN.md` first.

If no argument was supplied, choose the next item from `PLAN.md`:

- Pick the first unchecked `- [ ]` item under a `Product:` section in the earliest phase that still has one, in document order.
- Skip `Pi practice` items and the `Later / backlog` section.
- If the chosen item links to an existing spec, use that spec as the spec path and skip to the workflow.
- Otherwise treat the item's text and its phase context as the feature idea.
- If no unchecked Product item remains in the phases, stop and say so; do not invent a feature.

If an argument was supplied, use it as an existing spec path when it points to a spec file; otherwise treat it as the feature idea.

For a feature idea, follow the `/feature` preparation flow in `.pi/prompts/feature.md` before starting the implementation loop:

- Read `specs/000-template.md` and inspect the relevant code only enough to ground the spec.
- Ask concise clarifying questions when scope, behaviour, or trade-offs are ambiguous, and wait for the answers before finalizing.
- Create `specs/NNN-slug.md` with status `ready`, acceptance criteria, out of scope, verification, and docs impact; link it from the relevant `PLAN.md` phase.
- Do not implement code during this preparation stage.

Once the spec exists with status `ready`, call `subagent_workflow` with `file: "./.pi/workflows/feature-team.js"`, `cwd: "."` (the current project directory), and `args: { "spec": "<spec path>" }`. Do not implement code yourself.

Each role opens in its own Herdr tab when launched from Herdr. The workflow loops up to three times: developer implements and commits on `feat/<slug>`, auditor reviews read-only and runs `npm run check`, and merge gate returns `VERDICT: MERGE` or `VERDICT: BLOCK`. On a block, the next round continues on the same branch and addresses the feedback. After `VERDICT: MERGE`, an integration role pushes the branch, opens or reuses a pull request, waits for the required CI check named `check`, and merges to `main` only if CI passes.

Wait for the workflow to finish, then report which `PLAN.md` item was selected (if automatic), the branch, commits, checks, auditor findings, merge-gate verdict, integration result (pull request, CI status, merge outcome, or blocker), and anything still pending or needing manual Firefox verification.
