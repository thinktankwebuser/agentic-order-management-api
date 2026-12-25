# Autonomous software engineering — POC roadmap

## Purpose

Build a reusable, low-cost reference system for autonomous engineering: an authorised ticket becomes a verified, reviewed change and ultimately a live application through governed cloud/CI/CD execution. The project is a learning and portfolio experiment, not a production order-processing service or evidence of enterprise market share.

The application is a deliberately small Order Management REST API. Repository preparation may use workstation Codex. The autonomous execution being evaluated must run independently of the workstation. The first implementation uses GitHub Copilot cloud agent and GitHub Agentic Workflows (gh-aw); other platforms are evaluated later. Keep the previous [Copilot reference repository](https://github.com/thinktankwebuser/copilot-coding-agent-reference) unchanged.

## Roadmap

| POC | Capability / deliverable                                                                                                                                                                      | Exit evidence                                                                                                                                                             |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Governed autonomous ticket execution: readiness assessment, risk classification, human authorisation, deterministic admission, automatic assignment, cloud implementation, CI and audit trail | An authorised ticket produces a verified PR; pending, ambiguous and duplicate work is handled safely. Planned workflow approval and human merge are recorded, not hidden. |
| 2   | Independent verification: AI review, external black-box/holdout tests, commit-bound merge checks                                                                                              | A deliberately defective candidate passes its own tests but fails independent acceptance. New code invalidates stale verification.                                        |
| 3   | Self-correction: diagnose CI and review findings, bounded repair on the same PR, recovery and escalation                                                                                      | A repairable failure is corrected; an unrepairable one stops within limits and records a blocker.                                                                         |
| 4   | Ticket to live application: controlled merge, platform-neutral deployment, smoke tests, rollback                                                                                              | Verified code reaches a non-production live environment. A failed deployment prevents promotion or triggers recovery; deployed revision is demonstrated.                  |
| 5   | Backlog orchestration: decomposition, dependency-aware scheduling, concurrent isolated execution                                                                                              | Independent tickets can run together; dependencies wait for completed prerequisites; conflicting work is reconciled.                                                      |
| 6   | Platform comparison: use the same task contracts, acceptance harness and budgets across Copilot, Fabro, ProPR and Devin where feasible                                                        | Comparable success, reliability, human effort, cost, latency and governance results. A provider change does not require rewriting the application.                        |

Dependencies: POCs progress in order by default. Do not implement a later phase merely because its design is described here. Update the roadmap only when the maintainer agrees to a scope change. See [capability matrix](capability-matrix.md) and [current status](status.md).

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

## Scope constraints

- No AWS. Hosting for POC 4 is undecided; choose a low-cost platform at that stage.
- No database server, Docker or separate orchestration service for POC 1.
- No automatic merge, unbounded retries, broad credentials, or weakening branch protection.
- No custom dashboard, agent framework, multi-agent roles or Kubernetes unless a later phase justifies them.
- The API is intentionally non-production: in-memory state, no real customer data, no authentication yet. Do not expose it publicly without a suitable trusted boundary.
