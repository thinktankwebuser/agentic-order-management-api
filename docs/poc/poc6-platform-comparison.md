# POC 6 — platform comparison proposal

**Deferred by the maintainer on 2027-01-01.** Do not integrate Devin or Fabro.
The comparison below is historical research, not the current recommended next
execution. See [current status](status.md) and the
[unrepairable-work result](unrepairable-contract-results.md).

Researched 2027-01-01. Recommendation only: no platform installation, account
linking, subscription purchase, workflow implementation or billable execution is
authorized by this document. Roadmap scope and governance remain unchanged.

## Objective and existing evidence

The [original roadmap](roadmap.md) seeks a low-cost, governed ticket-to-verified-PR
process running independently of the workstation, with comparable outcomes across
platforms. POCs 1–5 already demonstrated assessment, admission, cloud coding,
review, independent HTTP acceptance, repair, deployment/rollback, decomposition and
concurrent execution. Rebuilding those controls in another orchestrator adds little
evidence. The next useful increment is whether the same task contract and trusted
verification work with a second execution platform, and how much setup, human
effort, time and cost that requires.

## Subscription and cost evidence

Copilot Pro and included GitHub AI credits were previously confirmed by the
maintainer. Their remaining balance has not been rechecked; they do not establish
Fabro provider access or Devin entitlement. ChatGPT/Claude plan details, model API
balances and Devin account status are not verified in this review. Running this
Codex conversation is not evidence of a particular paid subscription. Do not reuse
local authentication stores or assume subscription credentials are transferable.

| Consideration               | Fabro                                                                                                                                    | Devin Cloud                                                                                                                                   |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Smallest relevant execution | Direct `fabro exec` on an ephemeral cloud runner; a workstation-only session misses the original objective                               | One manually started managed Linux cloud session                                                                                              |
| Existing subscriptions      | No verified provider entitlement; model API/OAuth support must be checked for the selected release and account                           | No verified Devin entitlement; eligible ChatGPT subscriptions may cover GPT inference, but cloud machine usage still needs Devin quota/credit |
| Execution cost              | Model usage plus runner compute; no quoted flat per-task price or verified hard session-dollar cap                                       | Included quota, promotional credit or prepaid usage; no defensible per-task estimate before account/model selection                           |
| Infrastructure/setup        | Supply an isolated cloud runner, pinned binary, model credential and safe result retrieval; direct mode avoids a persistent Fabro server | Vendor supplies cloud machine and session UI; review repository integration permissions and Node 26/npm 11 setup                              |
| Additional capability       | Explicit provider/model choice and inspectable runtime; workflow graphs, checkpoints and routing could be evaluated later                | Managed alternative ticket-to-PR execution and account-native usage reporting                                                                 |
| Duplication to avoid        | Rebuilding existing review, repair, queues or dependency orchestration                                                                   | Repeating planning, review or deployment merely because Devin also offers them                                                                |

Fabro is [open source](https://docs.fabro.sh/getting-started/introduction).
Its [CLI reference](https://docs.fabro.sh/reference/cli) distinguishes direct `exec`
from server-backed workflows. The [quick start](https://docs.fabro.sh/getting-started/quick-start)
uses a server for `fabro run` and supports Linux x86_64/ARM64 and macOS ARM64.
[Model documentation](https://docs.fabro.sh/core-concepts/models) separates provider
selection, credentials and estimated usage pricing. Direct CLI execution is the
proportionate comparison; deploying the full server/graph system would exceed the
present experiment. API usage and hosted-runner consumption are separate costs;
GitHub AI credits do not pay a third-party provider. A wall-clock timeout is not
proof of a hard monetary cap. Provider eligibility, numeric allowance and actual
spending enforcement require verification before execution.

[Devin pricing](https://devin.ai/pricing) currently lists Pro at **US$20/month**,
Max at **US$200/month** and Teams at **US$80/month**. These are plan prices,
not estimates for this task. The [self-serve billing guide](https://docs.devin.ai/admin/billing/self-serve)
describes included quotas, prepaid on-demand credits, auto-reload and default
session spending settings; self-serve usage should not be estimated using old
Core/Team ACU prices. Account controls must be inspected before choosing a limit.

The official [ChatGPT sharing offer](https://docs.devin.ai/admin/billing/chatgpt)
advertises redemption by **January 3, 2027** for eligible individual Free accounts:
no card, US$200 promotional Standard Linux cloud credit lasting 30 days, with an
eligible linked ChatGPT plan paying GPT inference. Eligibility/availability is
unverified. The promotion stops covered sessions at expiry/exhaustion without a
charge; non-GPT usage is outside its coverage. Outside this offer, cloud machine
usage still needs Devin quota or credits. Do not assume an existing ChatGPT
subscription alone makes all Devin usage free.

## Recommendation

**Prefer Devin Cloud for this one controlled replay**, subject to account and
spending verification. It most directly tests an alternative managed cloud agent
without introducing a workflow or maintaining another service. This supersedes the
earlier provisional Fabro suggestion, not the approved roadmap. If the eligible
ChatGPT offer is available, it could avoid a new paid subscription; otherwise
present actual account access and any proposed charge for separate approval. Do
not purchase Pro or redeem/link accounts automatically. If an approved bounded
execution cannot be established, stop rather than substituting a paid path.

Fabro remains the better later candidate if the question becomes explicit
provider/model control or inspectable orchestration. Its direct mode is small, but
cloud execution still requires a runner and credential setup that Devin supplies.
Neither platform's advertised features prove repository-specific compatibility.

Devin's [GitHub integration documentation](https://docs.devin.ai/integrations/gh)
lists permissions broader than branch-content writes, including Actions and
workflows. Scope installation to this repository, inspect the actual consent and
retain protected main/human merge. Repository selection does not reduce each
permission's power within that repository. Do not provide deployment, assessment
or Copilot-assignment credentials. If these access boundaries are unacceptable,
use the proposed comparison as a blocker report, not authority to weaken controls.

## Controlled replay, after separate approval

1. Freeze the existing B contract from [issue #31](https://github.com/thinktankwebuser/agentic-order-management-api/issues/31)
   and base `d4e4d870652ec5ab02cab86e7a795adb8ea0b071`, matching the Copilot
   implementation's prerequisite revision. Exclude later filtering/summary changes.
   Preserve its permitted scope and acceptance criteria; do not give a solution diff.
2. Verify account access, a numeric execution allowance, available credit/quota and
   supported spending stop behavior. Disable auto-reload and additional paid usage;
   document any control that is advisory rather than enforced. Choose one standard
   Linux session with a supervised wall-clock bound, no automatic retries, no
   automatic reviews/repair/merge or deployment. Do not implement a new workflow.
3. Use a dedicated replay branch based on that exact SHA. Require the session to
   verify its starting commit before coding, use Node 26/npm 11, and return a
   reviewable result. The replay base is deliberately historical: do not target
   current main for a merge that would reintroduce already-shipped work.
4. Reuse clean `npm ci`, `npm run verify`, independent code review and the unchanged
   maintainer-controlled HTTP oracle in **filter** mode against the exact output
   commit. Verify strict supported filters, stable order, no-match results,
   unfiltered behavior, invalid/repeated/extra-query rejection and unchanged state.
   Candidate edits cannot change the acceptance oracle. No new acceptance framework.
5. Compare with Copilot [PR #35](https://github.com/thinktankwebuser/agentic-order-management-api/pull/35)
   and [247-second implementation job](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/53078119172).
   Record setup and active execution separately, output SHA, correctness, human
   interventions, exact checks, selected model/mode, quota/credit delta and available
   monetary usage. [Devin Session Insights](https://docs.devin.ai/admin/billing/usage)
   reports per-session usage; availability and units must be checked in the account.
   Copilot implementation credits were unavailable, so a complete cost ranking is
   not possible. Report unknown values explicitly.

The existing oracle SHA-256 is
`624e91f059eceda9e6b05d5ba8cc26c6078de995e773d81602e023c59bd8b312`, currently
stored at `/tmp/poc5-planning/bc-acceptance.mjs`. Preserve the reviewed file before
execution; if unavailable, stop and re-establish the trusted acceptance baseline
rather than accepting candidate-owned substitutes. See [POC 5 evidence](poc5-results.md).

One replay measures portability and observed effort, not a statistically reliable
platform ranking. The task and solution are public; no solution-blind comparison
is claimed. Different/undisclosed models and historical timing confound attribution.
A single provider selection does not demonstrate automatic multi-provider routing,
automated dependency enforcement, unattended repair or general reliability.
