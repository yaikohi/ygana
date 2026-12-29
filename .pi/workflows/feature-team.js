const spec = String(args.spec ?? "").trim();
if (!spec) {
  throw new Error("args.spec is required, for example specs/001-site-toggle.md");
}

const slug = spec.split("/").pop().replace(/\.md$/, "");
const branch = String(args.branch ?? `feat/${slug}`);
const maxRounds = 3;

const readVerdict = (text) => {
  const matches = Array.from(String(text ?? "").matchAll(/VERDICT:\s*(MERGE|BLOCK)\b/g));
  return matches.length > 0 ? matches[matches.length - 1][1] : "UNKNOWN";
};

const readIntegrationVerdict = (text) => {
  const matches = Array.from(String(text ?? "").matchAll(/VERDICT:\s*(MERGED|BLOCK)\b/g));
  return matches.length > 0 ? matches[matches.length - 1][1] : "UNKNOWN";
};

let feedback = "";
let lastDeveloper = null;
let lastAuditor = null;
let lastGate = null;
let integration = null;
let integrationVerdict = "NOT_RUN";
let verdict = "UNKNOWN";
let rounds = 0;

for (let round = 1; round <= maxRounds; round += 1) {
  rounds = round;
  const followUp = round === 1
    ? ""
    : `\nContinue on the existing branch ${branch}; do not recreate or reset it. Fix every blocker and P0/P1 finding below, then add commits and re-run npm run check.\n\nFeedback to resolve:\n${feedback}\n`;

  const developerTask = `Work in the current project directory.

Implement this spec on the feature team's branch:
- Spec: ${spec}
- Target branch: ${branch}
- Base branch: main
${followUp}
Read AGENTS.md, PLAN.md, and the spec first. Inspect the repository state before changing anything. Create or continue ${branch} from main. If unrelated tracked changes exist, stop and report them rather than mixing them in. Never stage or commit unrelated files such as theloop.md. If the spec file is new and untracked, carry it onto ${branch} and commit it with the implementation. Implement only the spec scope, follow the repo invariants, add tests, run npm run check, update required docs/spec/PLAN bookkeeping, and commit with Conventional Commits. Do not push or merge to main; the integration step handles that.`;

  const developer = await runs.run(`developer-${round}`, {
    agent: "feature-developer",
    label: `Develop ${branch} (round ${round})`,
    task: developerTask,
  });

  const auditorTask = `Work in the current project directory.

Audit the feature team's branch read-only:
- Spec: ${spec}
- Branch: ${branch}
- Base branch: main

Read AGENTS.md, PLAN.md, and the spec. Inspect git status, git diff main...${branch}, and git log main..${branch}. Run npm run check yourself and report exact results. Verify every acceptance criterion, repo invariant, test, docs/spec/PLAN update, and commit hygiene requirement. Do not modify files, branches, the index, or commits. Report prioritized findings with evidence and end with VERDICT: APPROVE or VERDICT: REQUEST CHANGES.

Developer report:
${developer.output}`;

  const auditor = await runs.run(`auditor-${round}`, {
    agent: "feature-auditor",
    label: `Audit ${branch} (round ${round})`,
    task: auditorTask,
  });

  const gateTask = `Work in the current project directory.

Make the final merge-gate decision read-only:
- Spec: ${spec}
- Branch: ${branch}
- Base branch: main

Read AGENTS.md, PLAN.md, and the spec. Independently inspect the branch commits and diff against main, and re-run npm run check when feasible. Decide whether the branch is good enough to merge to main under the merge-gate criteria. Do not edit, commit, merge, or push. Your final line must be exactly VERDICT: MERGE or VERDICT: BLOCK, followed by a concise justification and required actions when blocked. On VERDICT: MERGE, the workflow's integration step will push the branch, open a pull request, wait for the required CI check, and merge to main only if CI passes.

Developer report:
${developer.output}

Auditor report:
${auditor.output}`;

  const gate = await runs.run(`mergeGate-${round}`, {
    agent: "merge-gate",
    label: `Merge gate ${branch} (round ${round})`,
    task: gateTask,
  });

  lastDeveloper = developer;
  lastAuditor = auditor;
  lastGate = gate;
  verdict = readVerdict(gate.output);

  if (verdict === "MERGE") {
    break;
  }

  feedback = `Merge gate (round ${round}):\n${gate.output}\n\nAuditor (round ${round}):\n${auditor.output}`;
}

if (verdict === "MERGE") {
  const integrationTask = `Work in the current project directory.

Integrate the approved feature branch:
- Spec: ${spec}
- Branch: ${branch}
- Base branch: main

Read AGENTS.md and the spec before acting. Push ${branch} to origin, open or reuse a pull request against main, wait for the required CI check named check on the current branch head to pass, and merge the pull request into main only if the check passes. After a successful merge, fast-forward the local main branch from origin/main without touching untracked files. Do not edit source, docs, tests, or specs; do not commit, amend, rebase, reset, or force-push. If push, CI, or merge is blocked, stop and report the exact failure without merging. End with VERDICT: MERGED or VERDICT: BLOCK, the pull request URL, the CI result, and the resulting main commit or blocker details.`;

  integration = await runs.run("integrator", {
    agent: "feature-integrator",
    label: `Integrate ${branch}`,
    task: integrationTask,
  });
  integrationVerdict = readIntegrationVerdict(integration.output);
}

const finalVerdict = verdict === "MERGE"
  ? (integrationVerdict === "MERGED" ? "MERGED" : "BLOCK")
  : verdict;

return {
  spec,
  branch,
  verdict: finalVerdict,
  mergeGateVerdict: verdict,
  integrationVerdict,
  rounds,
  developer: lastDeveloper.output,
  auditor: lastAuditor.output,
  mergeGate: lastGate.output,
  integration: integration ? integration.output : null,
};
