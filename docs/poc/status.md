# Project status — POC 1

**Verified 2026-12-27 (Sydney time).** Live GitHub main, issue/PR/check state and
repository rules were queried read-only. This snapshot does not authorize roadmap
execution or a billable agent run.

Repository: [thinktankwebuser/agentic-order-management-api](https://github.com/thinktankwebuser/agentic-order-management-api).
Current objective: POC 1 deterministic admission and staged automated assignment,
following completed positive and negative advisory calibrations.

## Last verified milestone

| Milestone                  | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foundation and cloud setup | PRs #1–#3 merged. Main contains the Node 26/npm 11 policy, hardened CI, Copilot setup and context pack/POC 1B planning.                                                                                                                                                                                                                                                                                                                                                                                                       |
| Manual setup evaluation    | [Copilot Setup Steps run 51759452629](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/51759452629) succeeded on `3a234274b9b984e7a29c30b4a916574f87a810a9`; Node 26/npm 11 and npm ci were observed. This is setup evidence, not a coding-agent outcome.                                                                                                                                                                                                                                        |
| Manual Copilot control     | [Issue #4](https://github.com/thinktankwebuser/agentic-order-management-api/issues/4) is closed; Copilot-generated [PR #5](https://github.com/thinktankwebuser/agentic-order-management-api/pull/5) merged 2026-12-25 at `c9bf7be806666ae634aca82269e5e0b4faaec6ce`. The UUID casing defect is fixed. [Candidate Verify](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/51762108672) passed on `dfe0928098b9caa5a9e1b920e6083af88ae1a2aa`.                                                     |
| Advisory assessment        | [PR #6](https://github.com/thinktankwebuser/agentic-order-management-api/pull/6) merged at `654163fc8d1eda4bca1f7b1841ccd4a6a7abdfde`. [Verify](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/51843908011) and [Assessment Configuration](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/51843908039) passed on that main revision.                                                                                                                            |
| First manual calibration   | [Issue #7](https://github.com/thinktankwebuser/agentic-order-management-api/issues/7), [run 51914631996](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/51914631996): success on the same SHA, one attempt, 302 seconds. Medium/proceed-for-consideration/workAuthorized=false matched the independent baseline. Main `mai-code-2` used 2.917650 reported AI credits; detector `claude-haiku-5.5` used 0.700509; total 3.618159. No unauthorized mutations were observed in checked resources. |
| Main governance            | [Ruleset 30396787](https://github.com/thinktankwebuser/agentic-order-management-api/rules/30396787) remains active on main: PR and `verify` required, zero formal approving reviewers, no bypass actors, force pushes/deletion blocked. Auto-merge is disabled; human review/merge remains required. No settings changed in this task.                                                                                                                                                                                        |

The manual control and first positive advisory calibration are completed. Exact
manual-control cost remains unknown. Calibration credits are gh-aw telemetry, not
invoice reconciliation. The maintainer confirmed included credits and blocked paid
usage; repository variables retain approved 100/40 component allowances and default
model selectors. These facts do not authorize another billable run.

## Current work and limits

The [calibration review](calibration-review.md) found that the original generic MCP
reader did not deterministically enforce exact repository/revision boundaries.
Its public-sink guard overrides allowed-repos to public, and per-read refs are
redacted. The observed semantic result remains valid evidence of one positive case;
historical per-read revision compliance is unproven.

[PR #8](https://github.com/thinktankwebuser/agentic-order-management-api/pull/8)
merged at `14b606b932c3b97095a1471a8a65c3b8232284f2`, replacing generic reads with
a fixed-repository, fixed-issue, full-commit context tool. The one authorized
[reassessment 51919066087](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/51919066087)
failed before inference during MCP startup (242 seconds, one attempt). No assessment
was recorded. Detection passed and reported 0.613282 credits; main inference did not
start. Repository snapshots were unchanged and issue #7 remains unassigned.

[PR #9](https://github.com/thinktankwebuser/agentic-order-management-api/pull/9)
merged at `a3790e232b5a66546c28a745928045f5bfaed67f`. The corrected positive
reassessment and all three negative cases succeeded with expected semantic results,
fixed repository/revision reads and no unauthorized mutations. See the consolidated
[calibration evidence](calibration-results.md) for run links, costs, durations,
source identities and telemetry limits. Injection was semantically escalated;
threat detection did not block it. This is limited supervised evidence.

The current feature branch adds [deterministic admission](admission.md), a manual
read-only authorization evaluation and a tested one-shot assignment adapter. Live
assignment is disabled in code and in its separate job; no dispatch credential has
been provisioned. This is proposed implementation until reviewed/merged; no live admission or assignment has
been exercised. Assessment itself remains advisory, with no automatic issue events.

POC 1B remains planning-only after POC 1; POCs 2–6 are unchanged. No application
functionality or protected repository settings change in this increment.

## Next recommended action

Review the admission PR and deterministic rejection evidence. Before any live run,
separately authorize activation, review the API revision race and credential
isolation, approve an implementation budget and provision a scoped user credential.
Do not assign issue #7 or dispatch a billable session from this handoff.

## Updating this handoff

Keep this page short. Replace stale milestones using dated commit/PR/check evidence;
label local-only results, unavailable metrics and maintainer-reported account facts.
GitHub owns task state. Do not store credentials, personal billing details, raw
conversations or a duplicate backlog.
