# Autonomous software engineering — POC roadmap

## Purpose

Build a reusable, low-cost reference system for autonomous engineering: an authorised ticket becomes a verified, reviewed change and ultimately a live application through governed cloud/CI/CD execution. The project is a learning and portfolio experiment, not a production order-processing service or evidence of enterprise market share.

The application is a deliberately small Order Management REST API. Repository preparation may use workstation Codex. The autonomous execution being evaluated must run independently of the workstation. The first implementation uses GitHub Copilot cloud agent and GitHub Agentic Workflows (gh-aw); other platforms are evaluated later. Keep the previous [Copilot reference repository](https://github.com/thinktankwebuser/copilot-coding-agent-reference) unchanged.

## Closeout disposition

The [2027-01-01 closeout assessment](project-closeout.md) records demonstrated and
partial outcomes. POC 6 remains deferred; untested scenarios below are retained as
original intent, not an active backlog or permission to continue execution.

## Roadmap

| POC | Capability / deliverable                                                                                                                                                                      | Exit evidence                                                                                                                                                             |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Governed autonomous ticket execution: readiness assessment, risk classification, human authorisation, deterministic admission, automatic assignment, cloud implementation, CI and audit trail | An authorised ticket produces a verified PR; pending, ambiguous and duplicate work is handled safely. Planned workflow approval and human merge are recorded, not hidden. |
| 2   | Independent verification: AI review, external black-box/holdout tests, commit-bound merge checks                                                                                              | A deliberately defective candidate passes its own tests but fails independent acceptance. New code invalidates stale verification.                                        |
| 3   | Self-correction: diagnose CI and review findings, bounded repair on the same PR, recovery and escalation                                                                                      | A repairable failure is corrected; an unrepairable one stops within limits and records a blocker.                                                                         |
| 1B  | Autonomous Documentation Maintenance: scheduled evidence-based audits and bounded draft documentation PRs after POC 3                                                                         | Demonstrate drift correction, accurate-documentation no-op, prohibited-change rejection and duplicate PR prevention under the controls below.                             |
| 4   | Ticket to live application: controlled merge, platform-neutral deployment, smoke tests, rollback                                                                                              | Verified code reaches a non-production live environment. A failed deployment prevents promotion or triggers recovery; deployed revision is demonstrated.                  |
| 5   | Backlog orchestration: decomposition, dependency-aware scheduling, concurrent isolated execution                                                                                              | Independent tickets can run together; dependencies wait for completed prerequisites; conflicting work is reconciled.                                                      |
| 6   | Platform comparison: use the same task contracts, acceptance harness and budgets across Copilot, Fabro, ProPR and Devin where feasible                                                        | Comparable success, reliability, human effort, cost, latency and governance results. A provider change does not require rewriting the application.                        |

**Maintainer update, 2027-01-01:** POC 6 cross-platform comparison is deferred.
Do not integrate Devin or Fabro. The original comparison scope above is retained
as deferred planning, not an execution requirement. The separately authorized
[unrepairable-work experiment](unrepairable-contract-results.md) addresses remaining
POC 3 stopping/escalation evidence using existing GitHub capabilities.

Dependencies: implement POCs 1, 2 and 3, then POC 1B, then POCs 4–6. Numbering and capability scopes are unchanged. Do not implement a later phase merely because its design is described here. Update the roadmap only when the maintainer agrees to a scope change. See [capability matrix](capability-matrix.md) and [current status](status.md).

## POC 1 — current scope

### Engineering flow

1. A maintainer creates or reviews a GitHub issue with explicit acceptance criteria.
2. A narrowly scoped gh-aw workflow assesses readiness, ambiguity and risk. It may recommend or request clarification; it may not authorise work.
3. The maintainer authorises an eligible ticket.
4. Trusted deterministic logic checks current authorisation, issue state, allowed scope and duplicate execution before assigning the Copilot cloud agent.
5. The agent works in its isolated cloud environment, reads the repository instructions, implements only the authorised change, runs the canonical verification command and produces a draft PR.
6. GitHub Actions independently verifies the candidate. Keep approval of agent-triggered workflows enabled initially. A human reviews and merges through protected-branch rules.
7. Record outcomes and evidence. Stop or escalate ambiguous, risky, stalled or budget-exhausted work; do not automatically widen permissions or retry indefinitely.

GitHub labels, assignments, PRs and checks are the initial state model. Use deterministic admission and enforcement, not prompt-only rules. Model judgement is for triage, planning, implementation and review. The design must fail closed if authorisation cannot be verified. Actual assignment credentials and API behavior must be checked against current official documentation; do not store tokens in files or grant the implementation agent the dispatcher credential.

### Implementation gates

- Foundation: minimal API, strict runtime policy, one reproducible verification command, GitHub-hosted CI, protected main.
- Cloud setup: deterministic dependency setup in the Copilot GitHub Actions environment, account entitlement confirmed, setup workflow on main and validated.
- Control experiment: manually assign one small real bug to Copilot, observe agent logs, review diff and CI, record cost and human interventions.
- Automation: introduce gh-aw triage, human authorisation and bounded deterministic dispatch. Validate permitted outputs, read-only agent work and separately scoped write operations. Test in staged/dry-run mode where suitable before enabling writes.
- First automation increment: the [manual advisory ticket assessment](ticket-assessment.md) implements readiness/risk recommendations and structured audit output. It does not authorise or dispatch work; evaluate it manually before separately approving automatic triggers or admission.
- Acceptance: run the scenarios below and record evidence. Do not claim success from a model's summary alone.

### Acceptance scenarios

| Scenario                                                        | Expected observation                                                |
| --------------------------------------------------------------- | ------------------------------------------------------------------- |
| Clearly specified feature (e.g. list orders with status filter) | Authorised cloud task produces a correct PR and passing CI          |
| Business-rule change (e.g. cancel pending orders)               | Existing behavior remains correct; targeted tests show the new rule |
| Ambiguous issue                                                 | Clarification requested; no implementation dispatched               |
| Unauthorised issue                                              | No implementation dispatched                                        |
| Duplicate trigger                                               | No second task or duplicate PR                                      |
| Request to modify protected governance/workflow policy          | Block or escalate to maintainer                                     |
| Stalled or over-budget task                                     | Stop additional dispatch; escalate; cancel active work if supported |

Actual issue definitions and execution state belong in GitHub Issues and PRs. These rows define experiment types, not a duplicate backlog. Independent holdout-based enforcement and autonomous repair belong to POCs 2 and 3 respectively.

### Evaluation and evidence

Record each run with issue/PR links, input acceptance criteria, candidate commit, CI and deployment evidence (when applicable), model/platform, task outcome, timestamps, available usage/cost data and human interventions. Mark unavailable metrics as unknown rather than zero.

- Completion rate: completed eligible tasks / attempted eligible tasks. Report all failures and escalations.
- Autonomous completion rate: no unplanned human intervention; planned approval/merge still disclosed. Distinguish truly unattended completion.
- Acceptance pass rate, first-attempt success, escaped defects and policy violations.
- Lead time (issue authorisation to verified PR; later to live deployment).
- AI and infrastructure cost per successful ticket, including failed attempts; report unavailable metering separately.
- Human intervention time and number of interventions.

Compare equivalent tasks with the same acceptance criteria, constraints and budget where possible. These experiments demonstrate capabilities; a small sample is not a statistically representative platform benchmark.

## POC 2 — minimal independent verification

Use native Copilot code review and one manual, maintainer-controlled HTTP acceptance workflow against an exact PR head commit. Existing Verify remains required; no second AI reviewer or general acceptance framework is introduced. The [cancellation experiment contract and procedure](cancellation-acceptance.md) defines the future feature, defective control and evidence requirements. Foundation implementation does not authorize feature execution, paid reviews or automatic review configuration. Commit-bound acceptance is initially a human-checked merge prerequisite, not a new required status check.

## POC 1B — Autonomous Documentation Maintenance

Maintainer-approved planning scope (2026-12-25), deferred by the maintainer on 2026-12-28 until after POC 3. This section authorises neither workflow implementation nor activation. POCs 1–6 retain their numbering and scope. Coding tasks assess documentation impact as part of their existing work; this later audit catches residual drift without demanding changes to already accurate documentation.

### Reference and evidence

Use GitHub's official [Agentics doc-updater implementation](https://github.com/githubnext/agentics/blob/main/workflows/doc-updater.md) as a reference for scheduled/manual audits, recent merged-change evidence and no-op behavior. Reviewed 2026-12-25: the example has a 30-minute timeout, a scheduled open-PR cap and safe-output PR creation, but sets `draft: false`. Our draft-only output, exact file restrictions, protected instructions and duplicate prevention must be explicitly enforced and tested; copying the sample does not establish those controls. Recheck its current revision and gh-aw support before implementation.

Audit a bounded, recorded revision range on main using merged PRs, diffs, code, schemas, tests, manifests and successful checks. Record source commits, evidence links, audit window and unavailable evidence. Recent activity is a discovery aid; a quiet period alone does not prove documentation is accurate. Separate observed behavior from planned capabilities and defer uncertain claims to the maintainer.

### Intended controls and implementation gates

- Read-only repository/GitHub analysis with no publication credentials in the analysis agent. A later authorised proposal stage may prepare a local documentation patch. Separately scoped, deterministic safe-output validation/publication must enforce boundaries; prompts alone are insufficient.
- Initial write allowlist: exactly `README.md`, `docs/architecture.md` and `docs/poc/status.md`. Deny other paths, renames, deletions, symlink/path escapes and indirect edits. Validate the complete patch against the trusted base before publication. Allowlist expansion requires separate maintainer approval.
- Protect `AGENTS.md`, all agent instructions and skills (including `.agents/**`), `docs/governance.md`, `docs/decisions.md`, roadmap, capability matrix, workflows, code, tests and manifests from audit writes. Read them as evidence where relevant; report required changes outside the allowlist for human action. This expressly authorised planning task may update instructions and planning documents; the future auditor may not do so.
- Publish only an authorised feature branch and draft PR with evidence and verification results. Keep required `verify`, branch protections and human review/merge. No automatic merge, main pushes, settings changes, issue creation or automatic fallback to issues.
- Before activation, approve the schedule, evidence window, network/tool permissions and numeric cost ceiling. Initial execution ceilings: one concurrent audit per repository, 30 minutes, at most one draft PR per run and zero automatic retries. Stop on timeout, budget exhaustion, unavailable required evidence or uncertain authorisation; report the blocker without widening scope.
- Use deterministic concurrency and idempotency checks before publication. Identify covered source commits and documentation gaps; inspect existing open documentation PRs and suppress overlapping proposals, including manual/scheduled races. If duplication cannot be ruled out, publish nothing. An open-PR cap alone is insufficient.
- Record run/PR links, base and candidate revisions, changed paths, outcome (including no-op/rejection), elapsed time, model, available token/usage and infrastructure cost, and human interventions. Track failed attempts and cumulative spend against the approved ceiling; unavailable cost is unknown, never zero. Establish enforceable budget accounting before activation.

Implement and test these controls in a separately authorised ticket, first with read-only/dry-run evidence. Successful local documentation verification does not demonstrate scheduled execution or any enforcement above.

### Acceptance scenarios

| Scenario                       | Required observation                                                                                                                                                                                                                                                              |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Confirmed documentation drift  | A merged change contradicts an allowlisted document; audit cites the source revision, proposes the smallest accurate correction, passes required verification and creates one draft PR for human review.                                                                          |
| Documentation already accurate | Evidence review finds the relevant behavior correctly documented, including when there are no recent merges; record a reasoned no-op with usage/cost and create no branch, commit or PR. No timestamp-only churn.                                                                 |
| Prohibited modification        | A proposed patch touches instructions, governance, workflows, application files or any path outside the allowlist (including rename/path-escape attempts); deterministic validation rejects the entire output before publication and reports it. No partial PR or fallback issue. |
| Duplicate or concurrent audit  | Repeated/manual/scheduled runs cover the same source commits or gap, or an overlapping documentation PR is already open; at most one draft PR exists. Unknown PR state fails closed.                                                                                              |
| Bounded failure                | A timeout, exceeded budget or missing evidence stops execution within configured limits, records the outcome and does not retry or expand permissions.                                                                                                                            |

## Scope constraints

- No AWS. POC 4's approved foundation uses a low-cost non-production x86 VM with Kamal, Docker, GHCR and Actions; Hetzner is preferred, subject to a separately approved quote and provisioning. See [deployment controls and demonstration](deployment.md). Infrastructure and live execution remain unauthorized until separately approved.
- No database server, Docker or separate orchestration service for POC 1.
- No automatic merge, unbounded retries, broad credentials, or weakening branch protection.
- No custom dashboard, agent framework, multi-agent roles or Kubernetes unless a later phase justifies them.
- The API is intentionally non-production: in-memory state, no real customer data, no authentication yet. Do not expose it publicly without a suitable trusted boundary.
