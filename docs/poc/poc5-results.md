# POC 5 — order fulfillment and dependency experiment

Evidence reconciled on 2027-01-01. PRs #33, #34, #35 and #36 are merged.
Main is `1fb39852617004af5b6f69299d0f1ffc0fa258d8`, including shipping,
filtering and summary. The merged implementation passed repository verification
and unchanged combined HTTP acceptance. This completes the supervised POC 5
experiment within the capability limits below; no deployment or further agent
execution is authorized by this record. Parent #29 remains open as experiment
tracking; implementation issues #30, #31 and #32 are closed.

## Requirement and decomposition

The maintainer approved order fulfillment and status visibility as one business
requirement. Native Copilot CLI plan mode proposed the decomposition; the
maintainer-controlled contract and independent acceptance baseline were established
before consuming that proposal. Shell/file-write and GitHub MCP tools were disabled
during planning. The assistant refined the contracts before publishing the issues.

| Ticket                                                                                   | Contract                                                                        | Prerequisite and result                                                                                                              |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [Parent #29](https://github.com/thinktankwebuser/agentic-order-management-api/issues/29) | Order fulfillment and status visibility; shared experiment controls             | Native parent of all three tasks; remains open                                                                                       |
| [A #30](https://github.com/thinktankwebuser/agentic-order-management-api/issues/30)      | Persisted, idempotent shipping; conflicting ship/cancel transitions return 409  | [PR #33](https://github.com/thinktankwebuser/agentic-order-management-api/pull/33) human-merged; issue closed                        |
| [B #31](https://github.com/thinktankwebuser/agentic-order-management-api/issues/31)      | Optional strict status filter; unchanged unfiltered listing and insertion order | Native blocked-by #30; [PR #35](https://github.com/thinktankwebuser/agentic-order-management-api/pull/35) human-merged; issue closed |
| [C #32](https://github.com/thinktankwebuser/agentic-order-management-api/issues/32)      | Exact, read-only three-status counts; no query parameters                       | Native blocked-by #30; [PR #36](https://github.com/thinktankwebuser/agentic-order-management-api/pull/36) human-merged; issue closed |

GitHub API read-back confirmed the parent/sub-issue and blocked-by relationships.
B and C do not depend on each other. Their release followed A's verified merge,
rather than issue closure alone. A's final head
`0222cf648ee6057f13dd9c3423bd686920a1ffb4` passed
[Verify](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53064080096)
and seven maintainer-controlled shipping HTTP tests. It merged as
`a36ec5ef5cc5cc4783d23fa2003951fb2076991c`; its
[merge Verify](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53068144380)
also passed.

## Assignment failure, correction and confirmation

A's [admission run](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53059958952)
made one assignment but reported an uncertain confirmation. Independent reads
found the verified Copilot bot assigned and the durable reservation retained.
There was no second assignment POST. The initial coding session stopped with a
plan-only PR; implementation resumed after explicit human reconciliation and
authorization.

[PR #34](https://github.com/thinktankwebuser/agentic-order-management-api/pull/34)
corrected the confirmation design: make one POST, then use bounded read-only
reconciliation of persisted issue assignees, including ambiguous POST outcomes.
Confirmation matches verified bot node ID `BOT_kgDOC9w8XQ` and Bot type. Failure to
confirm retains the reservation and requires human review, never another POST.
The correction merged at `d4e4d870652ec5ab02cab86e7a795adb8ea0b071`, with
[successful Verify](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53070031294).

B/C's initial assessments requested clarification because their bodies did not
identify A and its verification evidence, which the restricted reader could not
recover from PR history. Verified prerequisite evidence was added without changing
acceptance criteria. The changed issue revisions required fresh assessments and
renewed maintainer confirmation of informational PR references.

Both revised assessments recommended medium/proceed without ambiguities:
[B assessment](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53076008362)
and [C assessment](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53076059600).
Neither recommendation itself authorized work. Each subsequently passed one
authorized admission and a human-approved protected environment gate:
[B admission](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53077720663)
and [C admission](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53077733761).

In both legitimate assignments the POST diagnostic reported an assignees array but
no verified bot in that response. The **first persisted-state GET confirmed the
assignment**; independent issue reads matched the same verified bot. One durable
reservation remained per ticket. No assignment POST was repeated. This demonstrates
the corrected confirmation during successful assignments; delayed visibility and
ambiguous failure branches have regression tests, not equivalent live trials here.
Live assignment was disabled after both outcomes were established.

## Concurrent execution and integration defect

All times below are UTC on 2027-01-01 and describe GitHub job execution, not precise
model inference activity.

| Execution                                                                                                         | Job interval      | Duration    |
| ----------------------------------------------------------------------------------------------------------------- | ----------------- | ----------- |
| [B implementation](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53078119172)     | 02:48:37–02:52:44 | 247 seconds |
| [C implementation](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53078287083)     | 02:50:15–02:55:51 | 336 seconds |
| [C integration repair](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53082936037) | 03:34:34–03:39:19 | 285 seconds |

B/C overlapped for **149 seconds**, from 02:50:15 to 02:52:44. They worked in
separate native cloud sessions from the verified prerequisite base.

Each initial final candidate passed its own verification, standalone HTTP
acceptance and separate Standards/Spec and native Copilot reviews. B had 270 tests;
C had 265. Their isolated green results did not establish integration correctness.
A local no-commit integration revealed conflicts in `src/app.ts`, README and
architecture documentation. Resolving the application conflict for diagnosis while
retaining both behaviors exposed a P2 contract defect: C reused the listing query
schema, which B had extended to allow `status`. Consequently,
`GET /orders/summary?status=PENDING` returned 200 instead of C's required 400.
Both the unchanged independent HTTP oracle and C's existing regression test failed.
No weakening or replacement of the tests was required to detect this integration
failure.

After B was human-merged, the maintainer authorized resuming C on its existing PR.
Copilot merged current main into that branch, resolved source/documentation
conflicts and introduced the separate empty `orderSummaryQuerySchema`. Listing
keeps its filter; summary rejects query parameters. The existing regression was
preserved. No dependencies, workflows, governance or orchestration changes were
needed for this repair.

## Final verification and merge boundary

The repaired PR #36 head is
`0bf76ece07da784560c16b0c8c64d296b9268ad5`, incorporating merged B. At that exact head:

- Clean `npm ci` and `npm run verify` passed using Node v26.15.1 and npm 11.21.3:
  lint, formatting, strict typecheck, **279 tests across seven files**, and build.
- The unchanged maintainer-controlled combined HTTP suite passed **seven tests**:
  empty state, persisted interleaved states, read nonmutation, idempotency and
  rejected transitions, strict queries, subsequent transitions, UUID behavior and
  OpenAPI. Shipping, filtering and summary agree on the same orders.
- Fresh independent Standards and Spec reviews found no actionable findings.
  [Native Copilot review](https://github.com/thinktankwebuser/agentic-order-management-api/pull/36#pullrequestreview-6580911705)
  recommended approval without actionable findings at the same head.
- [Verify](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53083226351)
  and [Deployment Configuration](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53083226362)
  passed at that head after human workflow approval. Container validation is not
  a deployment.

The combined HTTP oracle was prepared before candidate implementation and kept
outside candidate checkouts. Its SHA-256 is
`624e91f059eceda9e6b05d5ba8cc26c6078de995e773d81602e023c59bd8b312`.
It is a finite, public-contract check, not proof against hostile candidate code.
The oracle and raw local execution records currently reside under
`/tmp/poc5-planning`; they are not durable repository artifacts. This document
preserves their reported criteria, identities, outcomes and GitHub evidence links.

The maintainer merged PR #36 on 2027-01-01 at 07:13:34 UTC as
`1fb39852617004af5b6f69299d0f1ffc0fa258d8`; issue #32 closed immediately afterward.
Local main was fast-forwarded to that exact remote revision, preserving existing
local documentation edits through a retained recovery stash. A separate clean
worktree verified the merged implementation using Node v26.15.1 and npm 11.21.3:

- `npm ci` passed.
- `npm run verify` passed lint, formatting, strict typecheck, **279 tests across
  seven files**, and build.
- The unchanged combined HTTP oracle above passed **seven tests** against the
  built merged revision, including summary rejecting listing filters with 400.
- Main's [Verify](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53105406501)
  and [Deployment Configuration](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53105406488)
  both passed at the merge commit.

The first local HTTP attempt could not establish server readiness under sandbox
network restrictions. The unchanged command passed with loopback access permitted;
no source or oracle changes were made. Installation reports two moderate advisories
and unapproved esbuild/fsevents install scripts. No dependency or install-script
policy changes were made. This verifies the merged software, not deployment of the
POC 5 features to the existing server. Human merge was performed by the maintainer,
not by this documentation task.

## Usage, interventions and capability limits

Planning reported **12.464550 AI credits** using `claude-sonnet-5.5` in approximately
26 seconds. A five-credit planning ceiling was rejected before inference; the
successful request used the CLI's minimum supported 30-credit ceiling. A's
assessment reported **3.426543 credits**. B/C's four assessments, including initial
clarification outcomes, reported **10.681689 credits**. These known components total
**26.572782 reported credits**, not total experiment cost or reconciled billing.
Implementation and review credit totals were unavailable. Repair logs identify
`gpt-6-luna`, but do not establish its credit consumption. Unknown usage is not zero.
Existing 100/40 assessment allowances were retained.

Human interventions included contract review and ticket release, protected
environment approvals, manual reconciliation of A's uncertain assignment outcome,
authorization to resume its stopped session, clarification of prerequisite evidence,
renewed issue/reference-bound approvals, agent-workflow CI approvals, human merges,
and authorization of C's integration repair. Human intervention time was not timed.
This is supervised autonomous implementation, not unattended backlog operation.

Demonstrated: native planning and issue relationships; maintainer-verified dependency
sequencing; concurrent isolated coding; successful persisted-state assignment
confirmation; independent exact-head checks; integration-defect detection and
same-PR repair with unchanged acceptance criteria.

**Not demonstrated:** native blocked-by relationships automatically preventing
assignment, automatic release of dependent work after independent acceptance and
merge, autonomous integration scheduling, general unattended recovery, or complete
cost accounting. No blocked assignment was attempted to test enforcement. The
experiment used an explicit maintainer release check and existing admission; no
custom dependency gate was added. A native relationship expresses a dependency but
is not evidence of enforced scheduling.

Read-back confirmed `LIVE_ASSIGNMENT_ENABLED=false`, `POC4_DEPLOY_ENABLED=false`,
`DOC_UPDATER_ENABLED=false`, and automatic merge disabled. No additional sessions,
assignment retries, deployments or infrastructure were authorized by this record.
