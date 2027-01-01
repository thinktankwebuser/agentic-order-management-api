# Project closeout — supervised autonomous engineering

Assessment dated 2027-01-01. Evidence base: merged main
`95298a8bdace5093c0c8aec17612aced2127ac7d`, the linked experiment records and
closed control PR #38. This closes the approved experiments, not every roadmap
capability. It does not authorize another run, platform integration or production use.

## Original objectives and outcomes

The [roadmap](roadmap.md) and [decisions D01–D12](../decisions.md) sought a small,
low-cost reference for authorized ticket-to-verified-change and live delivery using
cloud/CI execution. Workstation preparation was explicitly outside the autonomous
platform being evaluated. Cross-platform comparison was an original POC 6 objective;
the maintainer subsequently deferred it. Devin or Fabro integration is not a
condition of this closeout.

**The core delivery path worked under supervision.** Copilot fixed a real UUID bug,
implemented listing and cancellation, then delivered shipping, filtering and summary.
Independent checks found defects that candidate tests or isolated reviews missed.
A baseline reached a private non-production server; a deliberately bad release
was rejected and automatically rolled back. Repair succeeded on a recoverable
failure and stopped without changes on a contradictory contract. This is evidence
of useful delegated engineering, not an unattended software factory or production readiness.

| Capability / experiment              | Demonstrated                                                                                                                                                                                                                                   | Boundary / disposition                                                                                                                                 |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| POC 1: assessment and execution      | Positive and three negative assessments; revision-bound admission; cloud implementation through human merge. [Calibration](calibration-results.md), [execution](status.md#completed-end-to-end-poc-1-experiment)                               | Manual intake and authorization; one sample per negative. Injection was semantically escalated, not blocked by the detector.                           |
| POC 2: independent validation        | Native review found a real request-body defect; trusted HTTP checks rejected a defective persistence control and stale-head evidence. [Results](poc2-calibration-results.md)                                                                   | Finite public checks; exact-head acceptance remained a human merge prerequisite, not an enforced required status.                                      |
| POC 3: repair and escalation         | Native automatic CI repair on PR #23; one explicitly requested session on PR #38 preserved contradictory tests and stopped with a blocker in 155 seconds. [Repair](poc3-calibration-results.md), [safe stop](unrepairable-contract-results.md) | Partially demonstrated bounds: voluntary stopping, not timeout/credit exhaustion or an enforced multi-session attempt limit.                           |
| POC 1B: documentation                | Refined audit found genuine drift and produced draft PR #27. [Controls and results](documentation-maintenance.md)                                                                                                                              | First audit missed discrepancies; final link required human repair. Scheduling, accurate no-op and prohibited/duplicate scenarios remain uncalibrated. |
| POC 4: live delivery                 | Exact-image baseline; bad cancellation control booted, failed smoke, rolled back once and passed recovery. [Evidence](deployment.md#supervised-experiment-results)                                                                             | Synthetic in-memory data; no data recovery, durability or availability guarantee. Later POC 5 features were not deployed.                              |
| POC 5: decomposition and concurrency | Native planning, sub-issues and dependencies; A verified/merged before B/C release; 149 seconds of concurrent job execution; integration defect detected and repaired. [Results](poc5-results.md)                                              | Release and merge were human-controlled. Automatic dependency blocking/release and autonomous integration scheduling were not demonstrated.            |
| Deferred / unproven                  | POC 6 platform comparison and C10 routing; durable worker recovery; unattended queue operation; complete cost-per-success metrics                                                                                                              | These are explicit limits, not capabilities inferred from configuration or successful small tasks. See [matrix](capability-matrix.md).                 |

## Native capabilities and custom mechanisms

GitHub supplied issues, sub-issues/dependency metadata, Copilot planning/coding/review,
Watch and fix, isolated cloud sessions, Actions, artifacts, concurrency, environments
and protected-main rules. gh-aw supplied compilation, sandboxing, MCP support,
threat detection and separate safe-output publication. Kamal supplied deployment
and rollback; Docker/GHCR supplied revision-addressable images. These reused tools
avoided a separate agent service, scheduler, dashboard or orchestration platform.

We built the repository-specific assessment policy and report validation, an
allowlisted commit-bound evidence reader, digest-bound admission and reservations,
one-shot assignment with persisted-state reconciliation, trusted HTTP assertions,
and deployment identity/promotion/rollback scripts. Those controls addressed real
boundaries, but also created a second system to maintain around a small API.
Native issue relationships alone did not enforce our acceptance-and-merge prerequisite;
we deliberately retained a human release check rather than build another controller.

## Value, complexity and human work

The strongest engineering value was **independent verification**, not the amount of
code generated. The persistence control passed its own tests but failed trusted
acceptance. Separate green filtering/summary candidates still failed integration:
a shared schema admitted a prohibited summary query. The unchanged combined oracle
and existing regression exposed it; supervised same-PR repair resolved it.
Native code review found another defect beyond the initial HTTP suite's coverage.
These are concrete reasons to combine review, regression tests and external checks.

The governance machinery also generated substantial operational work. Evidence-reader
hardening exposed an MCP startup incompatibility (PRs #8/#9). Admission initially
mistook informational references for implementation links (PR #14). Repeated
assignment-confirmation failures culminated in PR #34's persisted-state reads:
a successful POST response was not reliable proof of visible assignment. The
corrected B/C assignments each used one POST and confirmed on their first read.
Uncertain outcomes never justified repeating the write. These repairs improved
safety but show that automation infrastructure can consume more effort than the
business task; the records do not establish a net productivity gain.

Humans reviewed contracts, clarified issues, confirmed reference digests, approved
protected jobs and agent CI, initiated acceptance, authorized repair, reconciled
uncertain assignment, provisioned access, inspected evidence and merged changes.
The final conflict trial also needed explicit preparation, one repair request and
closure. Planned approvals are valuable governance, but must not be counted as
unattended autonomy. Hands-on time was not measured. Server disk pressure and
historical runner OOM events further show that reusing cheap shared infrastructure
has operational costs even without new hosting.

## Enterprise patterns worth reusing

- Keep a small executable contract, reproducible verification command and concise repository instructions; treat issue text as untrusted evidence, not authority.
- Separate recommendation, authorization and mutation credentials. Bind approval to issue content, source commit and reviewed references; reject stale evidence.
- Treat a write timeout or unexpected response as uncertainty. Reconcile persisted state read-only and preserve reservations; never automatically repeat assignment.
- Keep acceptance outside candidate control, verify the exact head, and test integrated behavior before dependent changes are considered complete.
- Use native PR/environment gates and a human merge boundary. Deploy immutable artifacts, promote only after independent smoke, and retain one verified rollback target.
- Preserve failed checks and escalation reports. A successful agent job can correctly report a blocker while product CI remains failed.

These patterns transfer; this public single-maintainer POC does not validate
enterprise segregation of duties, tenant isolation, compliance or hostile-code containment.

## What we would change if starting again

Start with native assignment, review and CI plus one trusted acceptance scenario;
add custom admission only when its risk/authorization requirement is established.
The existing admission controls should not be removed casually, but their development
cost argues against treating them as the default starting architecture.

Probe authenticated GitHub assignment identity and persisted visibility before
building confirmation logic. Validate pinned framework startup without inference
before paying for semantic calibration. Specify complete contracts and prerequisite
evidence once, then batch approvals around stable revisions to reduce digest churn.
Keep the independent oracle stable through repair and test integration early when
parallel tasks share schemas or routes.

Record usage, human effort and failed-attempt cost from the first task, and retain
acceptance sources/output in durable artifacts rather than temporary worktrees.
Prefer existing isolated capacity for deployment where available; if sharing a
runner host, establish capacity ownership before image pulls and runtime changes.
Do not add a second platform merely to repeat already demonstrated capabilities.

## Costs, limitations and closeout state

Known figures are **partial telemetry, not reconciled billing**:

- Corrected positive assessment: 2.707076 AI credits; three negatives: 6.801264. Earlier positive/startup-failure usage is separately recorded in [calibration](calibration-results.md); these are not a project total.
- POC 1B's successful supervised audit reported 11.614757 credits; the first partial audit also consumed credits. [Audit record](status.md#poc-1b-successful-supervised-drift-correction).
- POC 5 planning and recorded assessments totaled 26.572782 credits, excluding unavailable implementation/review costs. B/C jobs ran 247/336 seconds with 149 seconds overlap; integration repair ran 285 seconds.
- The final conflict session ran 155 seconds and exposed token/model telemetry, but attributable credits were unavailable. Do not convert reused-context token totals into a guessed bill.

No defensible project-wide AI cost, hosting allocation, incremental Actions/GHCR
bill, cost per accepted ticket, human-time saving or platform ranking can be
calculated. Included-credit sufficiency and blocked paid overage were maintainer
confirmations, not invoice reconciliation. Tiny samples and deliberately selected
controls do not establish general success rates or prompt-injection robustness.

Public finite acceptance tests are not secret holdouts. Some raw HTTP evidence
remains under temporary local paths; expiring Actions artifacts are not a durable
audit archive. Documentation publication retains known repository-scope,
modify-only and external-race limitations. The ten-minute job timeout in the Copilot setup workflow was retained; this trial
did not establish a session-wide deadline or test timeout exhaustion. A per-PR
spending/attempt ceiling was not demonstrated. In-memory order
loss on restart/rollback remains intentional; the existing server's current health
and capacity were not rechecked for this documentation task.

PR #38 is closed unmerged. Read-back for this closeout confirmed live assignment,
deployment and documentation updater gates false; no settings changed. The
existing baseline service/credentials are not decommissioned by this record.
Human review and merge of this documentation PR are the only proposed next action;
further experiments, activation, cleanup or new paid services require separate decisions.
