# POC 1 — deterministic admission and staged assignment

## Authority and eligibility

A `proceed` assessment is necessary, never sufficient. The separately dispatched
Ticket Admission workflow is an explicit authorization request from the authenticated
`thinktankwebuser` maintainer, whose current repository permission must be admin or
maintain. Inputs identify an issue, assessment run and reviewed title/body SHA-256.
The required `authorize_revision` checkbox must explicitly be true. A label, issue
comment, claimed approval or model response cannot authorize work.

This increment is **dry-run only**. `LIVE_ASSIGNMENT = false` is a code constant;
the active admission job has no secret reference or write permission. A separate
assignment job is unconditionally disabled and cannot load its distinct secret. Its artifact says `workAuthorized: false`. It cannot be activated by setting
a repository variable. No automatic issue event or billable model is introduced.

The deterministic gate requires:

- A first-attempt manual dispatch on current main by the verified maintainer.
- An open, unlocked issue, no assignees, no comments and no prior assignment or
  linked-work events in the complete bounded timeline. Comments are excluded from
  assessment but Copilot receives them; reject rather than silently admitting
  unassessed instructions. A timeline reaching 100 entries requires human review.
- One unexpired `ticket-assessment` artifact from the exact repository's successful,
  completed, first-attempt manual Ticket Assessment run on current main. No caller
  artifact path, workflow choice or cross-repository lookup. Missing reports and
  failed/blocked runs fail closed. Artifact inventory, size and provenance are
  checked before parsing; artifact contents are never executed.
- Matching issue number, URL, state, update timestamp, title/body digest, workflow
  commit, run URL and attempt. Any main advancement requires reassessment. Maximum
  assessment age is 24 hours; future timestamps are rejected.
- Revalidation of the entire model finding contract through policy v1 and exact
  equality with the recorded derived result. Only low/medium, unprotected `proceed`
  is eligible. Unknown, high risk, ambiguity and malformed findings are rejected.

The structured admission artifact binds the actor, issue revision, assessed commit
and run. Errors fail the job without publishing an eligible decision. Download
artifacts within their 14-day retention; missing evidence never means approval.

## Duplicate prevention and one-shot adapter

Use GitHub Actions per-issue concurrency with cancellation disabled. Queued runs
re-read current state; this serializes this repository's admission workflow.
The separate assignment job and code constant are both disabled. On future activation
it verifies a maintainer user credential and Copilot assignability through GitHub's
GraphQL `suggestedActors(capabilities: [CAN_BE_ASSIGNED])` query. The fixed repository,
complete pagination, error-free response and unique `copilot-swe-agent` Bot with a
nonempty ID are required; incomplete evidence fails closed. The REST assignment
payload retains its separate `copilot-swe-agent[bot]` login.
It rechecks the issue and main, writes a durable reservation comment, then rechecks
the contract and requires the sole comment to match the exact returned reservation
ID, maintainer user ID/login/type and expected body before sending exactly one REST
assignment request. Missing, edited or replaced reservations fail closed. An existing comment/reservation,
assignee or prior assignment/linked-work event blocks subsequent admission.
Reservations remain on success, timeout or error; never automatically delete,
retry or recover them. Ambiguous outcomes require human reconciliation against
Actions, issue history and Copilot sessions. A fresh workflow run cannot simply
retry the consumed issue. The adapter never merges or modifies application files.

This is an at-most-one-attempt policy for this dispatcher, not an exactly-once
Copilot execution guarantee. External manual assignments bypass its concurrency.
GitHub's assignment API does not offer an atomic compare-and-assign against an
issue revision: an edit between the final read and write remains possible. These
limits must be reviewed before activation; no claim of atomic authorization is
made. Maintainer edits require new assessment and authorization, not relaxing
checks. Main pushes, automatic merge and security-setting changes remain forbidden.

## Credential and activation boundary

Reviewed against [GitHub's official assignment API documentation](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/cloud-agent/use-cloud-agent-via-the-api)
on 2026-12-27. Use the existing issue-assignment REST endpoint, with the fixed
repository, main base and default model selector. The API is public preview.
GitHub documents user-token authentication, with fine-grained PAT metadata read
and actions, contents, issues and pull requests read/write; a classic PAT requires
`repo`. GitHub App user-to-server tokens are another user-authenticated option.
Installation tokens are not supported for agent task execution. The read-only
`GITHUB_TOKEN` is deliberately insufficient for this assignment design.

A **new, separate dispatch user credential** would be required. Never reuse
`COPILOT_GITHUB_TOKEN` (assessment inference), expose it to analysis, or grant the
implementation agent the dispatch credential. Prefer a short-lived, repository-only
user token in a separately protected dispatch environment. Its documented broad
permissions are a residual risk; minimize lifetime and exposure. No credential or
environment is created by this PR. Runtime eligibility probes do not substitute
for entitlement, budget or workflow-approval checks.

Before activation, separately authorize and review credential provisioning,
protected environment access, current API behavior, the revision-race limitation,
spending ceilings and exactly one live experiment. Activate the separately isolated assignment job only after protecting its secret
with an approved environment, and change the disabled code constant through a
reviewed PR. The job revalidates all evidence before writing and retains per-issue
concurrency and reservations.
No automatic triggering, automatic retries or credit-policy changes are approved.
The admission workflow itself invokes no AI; a future assignment starts billable
Copilot work and needs its own approved allowance. Existing assessment 100/40
allowances do not authorize implementation spend.

## Verification boundary

Deterministic tests cover eligible admission, missing/stale/invalid/blocked evidence,
unauthorized actors, edited issues, protected/injected/incomplete findings, linked
work, previous assignments, reservation ordering, disabled writes and ambiguous
assignment failure without retry, duplicate attempts after ambiguous failures,
incomplete or invalid Copilot eligibility, and reservation identity/body tampering.
APIs are mocked: these tests do not demonstrate
live assignment, external concurrency or token entitlement. Canonical verification
continues to be `npm ci` then `npm run verify` on Node 26/npm 11. Application behavior,
assessment prompts, dependencies and repository protections are unchanged.
