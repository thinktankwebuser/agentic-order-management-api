# POC 1 — deterministic admission and staged assignment

## Authority and eligibility

A `proceed` assessment is necessary, never sufficient. The separately dispatched
Ticket Admission workflow is an explicit authorization request from the authenticated
`thinktankwebuser` maintainer, whose current repository permission must be admin or
maintain. Inputs identify an issue, assessment run and reviewed title/body SHA-256.
The required `authorize_revision` checkbox must explicitly be true. A label, issue
comment, claimed approval or model response cannot authorize work.

Admission defaults to **dry-run only**. The read-only admission job has no secret
reference or write permission; its artifact says `workAuthorized: false`. A separate
assignment job runs only when the manual `live_assignment` input is true and the
repository variable `LIVE_ASSIGNMENT_ENABLED` is exactly `true`. It uses the
`copilot-assignment` environment and passes activation to the existing adapter;
the script also requires the explicit live input. No automatic issue event or
additional assessment model is introduced. Preparing this path does not authorize
activation or a live dispatch.

The deterministic gate requires:

- A first-attempt manual dispatch on current main by the verified maintainer.
- An open, unlocked issue, no assignees, no comments and no prior assignment or
  implementation links in complete bounded history. Informational references need
  the separate exact confirmation below. Comments are excluded from
  assessment but Copilot receives them; reject rather than silently admitting
  unassessed instructions. Incomplete pagination requires human review.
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

## Informational references versus implementation

The first dry-run calibration failed because REST `cross-referenced` events for
calibration PRs #8/#9 were treated as implementation. A mention alone is insufficient
evidence of implementation, but also insufficient evidence that work is absent.
No issue or PR number is exempted by policy.

Use GitHub's [CrossReferencedEvent metadata](https://docs.github.com/en/graphql/reference/issues#crossreferencedevent)
and [PullRequest closingIssuesReferences](https://docs.github.com/en/graphql/reference/objects#pullrequest),
not keyword parsing, labels or model judgement. The fixed-repository query retrieves
all assignment, connection and cross-reference events, up to 100, rejecting errors,
null evidence, wrong issue/repository and additional pages. Closing-target lists
must also be complete. `willCloseTarget` alone is insufficient: a merged PR can
report false while retaining a closing-issue relationship (observed for control PR #5).

- Any prior `AssignedEvent` or `ConnectedEvent` remains an unconditional rejection,
  including removed assignments or disconnected work. Confirmation cannot override it.
- Closing links in either `willCloseTarget` or `closingIssuesReferences` reject.
- Cross-repository references, non-PR sources, open or closed-unmerged PRs, non-user
  authors and incomplete metadata remain ambiguous and reject. They require human
  reconciliation outside admission, not a checkbox override.
- A merged, human-authored, same-repository PR with no closing link is **eligible
  for review**, not automatically informational. The maintainer must inspect its diff
  and history, confirm it is contextual only and contains no implementation or prior
  execution of the assessed ticket, and supply `informational_references_sha256`.
  A non-closing implementation PR must never be confirmed informational. GitHub
  metadata cannot determine the semantic purpose of arbitrary changes; that decision
  remains explicit human responsibility. Without this confirmation, reject.

Prepare the snapshot using exported `readExecutionHistory` with a read-only GitHub
API adapter and `referenceReview` with the current issue and main SHA. Review every
returned PR at its `headRefOid`, including its closing links, before copying the
returned `sha256` into the manual dispatch. An eligible snapshot is not itself a
confirmation. Do not dispatch workflows merely to obtain the digest. The existing
verified maintainer identity/permission and explicit revision-authorization checks
also apply; issue content, labels and comments cannot supply this confirmation.

For example, from the repository root with an authenticated read-capable `gh`
session, inspect a snapshot locally without starting Actions or inference:

```sh
ISSUE_NUMBER=REPLACE_WITH_NUMBER node --input-type=module <<'JS'
import { execFileSync } from 'node:child_process';
import { readExecutionHistory, referenceReview, repository } from './.github/scripts/admit-ticket.ts';
const number = Number(process.env.ISSUE_NUMBER);
if (!Number.isSafeInteger(number) || number <= 0) throw new Error('Invalid issue number');
const api = async (path, method = 'GET', body) => JSON.parse(execFileSync('gh',
  ['api', path, '--method', method, ...(body === undefined ? [] : ['--input', '-'])],
  { encoding: 'utf8', ...(body === undefined ? {} : { input: JSON.stringify(body) }) }));
const issue = await api(`/repos/${repository}/issues/${number}`);
const main = await api(`/repos/${repository}/commits/main`);
const timeline = await readExecutionHistory(api, number);
console.log(JSON.stringify(referenceReview({ issue, mainSha: main.sha, timeline }), null, 2));
JS
```

Inspect each returned PR diff separately. Running this read-only command supplies
neither the maintainer's semantic confirmation nor authorization for a workflow.

The digest binds the repository, issue number/title/body digest, main commit and
complete sorted reference snapshot: event/PR IDs, PR number/URL, head SHA, updated
timestamp, author, title/body hashes and closing targets. Any change invalidates
confirmation, including adding/removing a reference. Leave the input empty when
there are no references. Eligible artifacts record the reviewed snapshot and digest
for audit; title/body contents are hashed rather than copied into the output.
The adapter refreshes history before reservation. The existing final-read/write
race still applies; this does not make GitHub assignment atomic.

## Duplicate prevention and one-shot adapter

Use GitHub Actions per-issue concurrency with cancellation disabled. Queued runs
re-read current state; this serializes this repository's admission workflow.
The assignment job remains opt-in and inactive until separately authorized and
configured. On live execution it verifies a maintainer user credential and Copilot assignability through GitHub's
GraphQL `suggestedActors(capabilities: [CAN_BE_ASSIGNED])` query. The fixed repository,
complete pagination, error-free response and unique `copilot-swe-agent` Bot with a
nonempty ID are required; incomplete evidence fails closed. The REST assignment
payload retains its separate `copilot-swe-agent[bot]` login.
Confirmation uses the persisted issue state, never the immediate assignment response:
a REST assignee of type `Bot` must have a `node_id` matching the Copilot bot ID
verified by the eligibility query, and the issue number must match. After the one
POST, including an HTTP error, malformed response or transport timeout, the adapter
performs at most three GETs two seconds apart (15-second timeout per request).
It stops on confirmation or fails uncertain with the reservation intact; it never
repeats the POST. Status/request IDs and response-shape/identity-match booleans are
logged without raw bodies, error text or credentials. Historical POST responses
were not retained, so the precise original response discrepancy remains unproven. GitHub returned REST login
`Copilot` during the first live experiment; the request alias
`copilot-swe-agent[bot]` is not a reliable confirmation identity.
It rechecks the issue and main, writes a durable reservation comment, then rechecks
the contract and requires the sole comment to match the exact returned reservation
ID, maintainer user ID/login/type and expected body before sending exactly one REST
assignment request. Missing, edited or replaced reservations fail closed. An existing comment/reservation,
assignee or prior assignment/implementation-link event blocks subsequent admission.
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

Before activation, separately authorize credential provisioning, protected
environment access, spending ceilings and exactly one live experiment. Retain the
documented API revision race and review current eligibility before execution.
After this preparation is reviewed and merged:

1. Configure `copilot-assignment` with required reviewer `thinktankwebuser`,
   main-only deployment access and administrator bypass disabled. Allow self-review
   for this single-maintainer POC so the maintainer can approve their own dispatch.
2. Store the separate, short-lived `COPILOT_ASSIGNMENT_TOKEN` only in that
   environment, never as a repository secret or assessment credential.
3. Only after separate approval, set the repository variable
   `LIVE_ASSIGNMENT_ENABLED=true`. Leave it absent or false otherwise.
4. Obtain a fresh assessment on the merged main commit and review the current
   issue and reference digests. Existing calibration authorization is dry-run only
   and does not authorize implementation.
5. With approval for one live experiment and its implementation spending limit,
   manually dispatch Ticket Admission with the approved evidence,
   `authorize_revision=true` and `live_assignment=true`. Inspect the read-only
   admission result, then approve the environment job for that exact run.
6. Observe the reservation, assignment, Copilot PR and required CI. Do not rerun
   failures or ambiguous outcomes. Disable the activation variable after the
   experiment; human review and merge remain required.

No environment, credential, activation setting or live run is created by this
preparation. The job revalidates all evidence after environment approval before
writing and retains per-issue concurrency and reservations.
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
Reference tests cover confirmed informational mentions, closing implementation PRs,
ambiguous sources, previous agent assignments, stale confirmations and incomplete
GraphQL evidence. Read-only queries against issues #7 and #4 verified the schema and
real informational/implementation metadata; no workflow dispatch is part of this correction.
APIs are mocked: these tests do not demonstrate
live assignment, external concurrency or token entitlement. Canonical verification
continues to be `npm ci` then `npm run verify` on Node 26/npm 11. Application behavior,
assessment prompts, dependencies and repository protections are unchanged.
