# Project status — POC 1

**Verified 2026-12-26 (Sydney time).** Live GitHub main, issue/PR/check state and
repository rules were queried read-only. This snapshot does not authorize roadmap
execution or a billable agent run.

Repository: [thinktankwebuser/agentic-order-management-api](https://github.com/thinktankwebuser/agentic-order-management-api).
Current objective: POC 1 automated ticket readiness and risk assessment, following
the completed manual Copilot control experiment.

## Last verified milestone

| Milestone                  | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foundation and cloud setup | PRs #1–#3 merged. Main contains the Node 26/npm 11 policy, hardened CI, Copilot setup and context pack/POC 1B planning.                                                                                                                                                                                                                                                                                                                                                   |
| Manual setup evaluation    | [Copilot Setup Steps run 51759452629](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/51759452629) succeeded on `3a234274b9b984e7a29c30b4a916574f87a810a9`; Node 26/npm 11 and npm ci were observed. This is setup evidence, not a coding-agent outcome.                                                                                                                                                                                    |
| Manual Copilot control     | [Issue #4](https://github.com/thinktankwebuser/agentic-order-management-api/issues/4) is closed; Copilot-generated [PR #5](https://github.com/thinktankwebuser/agentic-order-management-api/pull/5) merged 2026-12-25 at `c9bf7be806666ae634aca82269e5e0b4faaec6ce`. The UUID casing defect is fixed. [Candidate Verify](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/51762108672) passed on `dfe0928098b9caa5a9e1b920e6083af88ae1a2aa`. |
| Current main CI            | Remote main is `c9bf7be806666ae634aca82269e5e0b4faaec6ce`; [main Verify](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/51764527803) succeeded. The new assessment feature branch was based on this revision.                                                                                                                                                                                                                              |
| Main governance            | [Ruleset 30396787](https://github.com/thinktankwebuser/agentic-order-management-api/rules/30396787) remains active on main: PR and `verify` required, zero formal approving reviewers, no bypass actors, force pushes/deletion blocked. Auto-merge is disabled; human review/merge remains required. No settings changed in this task.                                                                                                                                    |

The manual control is completed, as confirmed by the maintainer and merged GitHub
evidence. Exact control-experiment usage/cost and human intervention totals were not
retrieved; they remain unknown. Historical entitlement/budget/approval confirmations
do not prove current gh-aw authentication or remaining credit balances.

## Current work and limits

The `feat/poc1-ticket-assessment` branch adds a manually dispatched gh-aw assessment,
[explicit risk policy and evaluation procedure](ticket-assessment.md), a structured
artifact recorder, focused tests and compile-only CI. It implements advisory parts
of C01/C02. Consult its PR checks and delivery report for the final published head
and actual verification results; this branch document is not evidence of a merge
or a successful live assessment.

No billable gh-aw run has been invoked during implementation. Authentication and
billing eligibility for gh-aw remain to be checked separately. Runtime model quality,
injection resistance and usefulness remain unverified until authorized manual
calibration. There are no automatic issue triggers, issue comments, authorization,
admission, Copilot assignment or implementation dispatch in this increment.

POC 1B remains planning-only, after POC 1. Independent holdouts, autonomous repair,
deployment, backlog concurrency and platform comparison remain future phases. The
OpenAPI Location header omission and other unaddressed test gaps remain separately
scoped; this task changes no application functionality.

## Next recommended action

Review the assessment PR and deterministic checks. After human merge, separately
authorize authentication/budget validation and a small manual calibration set
(complete, ambiguous, high-risk and injection-bearing tickets) before considering
automatic triggers or a separately governed admission/dispatcher ticket. A closed
issue #4 evaluation is retrospective and must not recommend new work.

## Updating this handoff

Keep this page short. Replace stale milestones using dated commit/PR/check evidence;
label local-only results, unavailable metrics and maintainer-reported account facts.
GitHub owns task state. Do not store credentials, personal billing details, raw
conversations or a duplicate backlog.
