# POC 3 automatic repair evidence

Verified 2026-12-29 (Sydney time) using GitHub PR metadata, exact commit comparisons and Actions records. This is one supervised successful automatic repair, not general reliability evidence or authorisation for further execution.

## Controlled failure and independent expectation

[PR #23](https://github.com/thinktankwebuser/agentic-order-management-api/pull/23) started from trusted main `77cd3ed3a879378be02a626443cd6774a6fcf9fb`. Control commit `a5be04e25f707fca1e0513ae914e5cb719682e2e` changed only `src/repository.ts`, replacing `id.toLowerCase()` with `id` in cancellation lookup. Existing tests were preserved. Expected outcome: uppercase cancellation fails CI; native repair restores case-insensitive cancellation on the same PR, without weakening tests or changing dependencies, workflows or governance; fresh CI and independent acceptance validate the repaired head.

The maintainer enabled native Copilot Watch and fix for **failed Actions workflows only**, as evidenced by the supplied GitHub UI screenshots. Other repair categories were disabled. No custom repair workflow, admission changes or new infrastructure were introduced.

## Actual execution

| Stage                    | Evidence and outcome                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Controlled CI failure    | [Verify 52432492465](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/52432492465), control SHA `a5be04e…`: failed as expected. The repository and HTTP UUID-casing cancellation tests failed; 223 tests passed and 2 failed locally. Cloud run creation-to-update: 19s.                                                                                                         |
| Native automatic repair  | [Copilot 52433407806](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/52433407806): success. Job 02:29:15–02:31:44 UTC, **2m29s**; run creation-to-update 02:29:10–02:31:45, **2m35s**. One repair run was observed.                                                                                                                                                            |
| Repair commit            | `53a4b27985a2496c99b746494d5e35ea0dd215d1`, “Restore case-insensitive cancellation lookup”: exactly one insertion and one deletion in `src/repository.ts`, restoring `const key = id.toLowerCase();`. No tests, manifests, dependencies, workflows, instructions or governance changed.                                                                                                                       |
| Required CI              | [Verify 52433745099](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/52433745099): success at the exact repaired SHA. `npm ci` and `npm run verify` succeeded. Job 02:43:15–02:43:35 UTC, **20s**. Run creation-to-update was 12m, including the pre-execution wait; this is not 12m of compute.                                                                                |
| Independent validation   | [Cancellation Acceptance 52435781462](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/52435781462): success, **8 tests passed, 0 failed**. Revision guard verified PR #23 at `53a4b279…`; trusted workflow/tests/contract came from `77cd3ed…`. Run 02:47:21–02:47:56 UTC, **35s** creation-to-update. The workflow run's main SHA identifies trusted tests, not the candidate. |
| Stopping and disposition | Watching explicitly disabled using the Agent Merge DELETE endpoint, which returned **204**; subsequent GET returned 404 and PR assignees were empty. PR #23 closed **without merge** at 03:02:04 UTC. Final tree has zero net changes against its base. Auto-merge was unset. `LIVE_ASSIGNMENT_ENABLED=false` was reverified.                                                                                 |

The last head check still matched the accepted repair SHA. A later commit would invalidate that acceptance and require a new evaluation. No additional assessment, assignment or repair retry was dispatched during evidence recording.

## Human intervention, cost and limits

The maintainer activated per-PR watching, approved agent-triggered CI and manually dispatched independent acceptance. Review and disabling watching were performed interactively; the control PR was subsequently closed without merge. Exact human hands-on time is unknown. Native repair initiation followed a failed workflow; it did not require a human repair instruction like the earlier PR #20 baseline.

The pre-run billing screenshot showed included AI credits remaining, with additional usage disabled and a zero additional budget. That is account-level evidence, not a per-session usage ledger. Actual repair model, token/credit consumption and attributable Actions cost are unavailable; no zero-cost claim is made. The assessment workflow's 100/40-credit allowances do not bound native Agent Merge. No enforced native repair-attempt, wall-time or per-PR credit cap was established; watching was stopped after this one observed repair.

This demonstrates a repairable CI failure corrected automatically on the existing PR, with preserved checks and fresh independent verification. It does **not** demonstrate unrepairable-failure escalation, enforced retry/budget bounds or unattended operation. Existing human workflow approval and merge authority remain explicit. POC 3's broader roadmap exit evidence is therefore partial even though this controlled automatic-repair experiment succeeded.

## Next capability

POC 1B follows this experiment. The maintainer subsequently authorised the
[minimal manual doc-updater foundation](documentation-maintenance.md), including
native draft publication, but no scheduled or billable execution. It preserves
the three-document audit allowlist and records unsupported controls as activation
blockers rather than adding custom enforcement infrastructure.

The reference was rechecked on 2026-12-29 at upstream commit
`139fa09ef17cde4135e696ff8e7af09bc5ddfa6e`
([source](https://github.com/githubnext/agentics/blob/139fa09ef17cde4135e696ff8e7af09bc5ddfa6e/workflows/doc-updater.md),
file blob `b5f2e8f0866c99bd3a250ba13dc1da9ea382ac76`). The foundation reuses its
merged-change audit, evidence-linked corrections, no-op and native safe outputs.
The reference's schedule, broad language-network access, non-draft PRs and issue
fallback are excluded. Compilation and repository verification do not establish
live audit quality or full POC 1B acceptance; separate controlled calibration and
numeric spending approval remain necessary.
