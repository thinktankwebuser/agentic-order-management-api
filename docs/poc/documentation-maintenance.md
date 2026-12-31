# POC 1B — manual documentation updater foundation

The [Documentation Updater](../../.github/workflows/doc-updater.md) minimally adapts
GitHub Agentics' [doc-updater](https://github.com/githubnext/agentics/blob/139fa09ef17cde4135e696ff8e7af09bc5ddfa6e/workflows/doc-updater.md).
It audits evidence, explains a no-op when documentation is accurate, or proposes
one draft PR for material drift. After a partial first run, the refined prompt
identified the missed drift in a second supervised run; human review corrected
one broken link. See the [verified result](status.md#poc-1b-successful-supervised-drift-correction). There is no
schedule and no further execution is authorised.

## Native controls

- Manual dispatch on this repository's main only, gated by
  `DOC_UPDATER_ENABLED == 'true'`. Leave that variable absent or false. No settings
  are changed by this implementation; a later approval must precede activation.
- Read-only analysis token, local GitHub MCP configured for the repository with
  merged-content integrity, sandbox/network controls and native threat detection. The explicit
  `secrets.GITHUB_TOKEN` selection avoids broader optional PAT fallback for GitHub
  reads and publication. The observed public-repository guard overrides the MCP
  allowed-repos scope to public; repository-only read enforcement is not proven.
  The existing Copilot inference credential remains separate.
- A checkout of the dispatch commit supplies authoritative file evidence. GitHub
  metadata discovers recent merged changes; MCP does not independently pin every
  read to that SHA, so claims must be checked against the local snapshot. Do not
  treat the model's evidence citations as deterministic attestation.
- Native workflow concurrency serializes updater runs. Native `skip-if-match`
  conservatively blocks analysis while **any** PR is open, using the simple
  repository-scoped open-PR query rather than a title search. API failure fails
  the gate. This avoids a custom gap classifier, labels or reservation store.
- Native safe outputs validate the whole patch against exactly `README.md`,
  `docs/architecture.md`, and `docs/poc/status.md`, before and after application.
  All other paths, including instructions, skills and governance, remain blocked.
  The sole root README protection exception is necessary to permit that agreed path.
- Publication runs separately with a write-capable job token: draft only, main
  base only, maximum one PR and three paths. No issue fallback, automatic closing
  keywords, assignments, comments, auto-merge or settings changes are configured.
  The framework publisher persists its checkout credential for native publication;
  analysis checkout does not. Candidate application commands are never run.
- Analysis has a 30-minute job timeout; publication has 10 minutes. Framework
  activation/detection/conclusion have their own job limits. This is not a single
  enforced 30-minute wall-clock deadline across the complete workflow.

The existing checksum-pinned v1.4.8 compiler, SHA-pinned v1.4.9 runtime and
configuration CI are reused. No application dependencies or new framework are added.
The upstream example's schedule, broad language-network allowlist, non-draft PRs
and issue fallback are deliberately excluded.

## Audit coverage

The prompt requires a separate evidence-based assessment of all three allowed
documents, checking substantive behavior, design, operational and milestone claims
against the dispatch checkout. A correction in one document does not finish the
audit. Reports must include checked claims and source evidence for each document,
including reasoned no-change conclusions. Routine SHA, timestamp and revision
bookkeeping do not warrant edits or a PR; source SHAs remain audit provenance.
Historical evidence remains intact. The refined prompt successfully found the
previously missed README and architecture discrepancies in run 52908759204. It
reported no change for status.md. One generated evidence link needed human
correction; this is bounded supervised evidence, not general audit reliability.

## Limitations and supervised execution

The existing roadmap remains authoritative. Native path checks do **not** provide
a configurable modify-only policy forbidding deletion, rename between allowed
paths or file-type changes to those three documents. The prompt forbids them but
is not enforcement. Native concurrency and the initial open-PR check also do not
provide atomic publication-time duplicate prevention against a PR opened by a
human or another workflow after the check. No custom enforcement is added here.
The maintainer accepted these documented limitations for supervised evaluation,
without requiring additional infrastructure. That bounded approval does not
authorise scheduling, unattended operation or further execution.

The first supervised run used inherited 100/40 main/detection allowances. The
second run verified temporary 20/5 limits and reported 11.614757 total AI credits;
its models, durations and component consumption are recorded in status.md. The
updater was disabled afterward and the previous 100/40 settings restored. Repository variables alone do not
authorise another run. Before any separately approved activation, verify both
budgets, included-credit availability and blocked paid overage, model selection,
engine cooldown eligibility and retry behavior. Record
actual model, available usage/cost, job/run duration, source SHA, outcome and human
interventions from native run artifacts/audit. Missing accounting is unknown.
PRs published with the default job token ordinarily do not trigger further
Actions runs. Do not assume Verify will start automatically; inspect the actual
checks and use a separately authorised supported CI-trigger mechanism before
merging an audit PR. No additional publication credential is introduced here.
This evidence/link follow-up includes no new run, rerun, schedule, credential or
settings change.

## Controlled evaluation after separate approval

Review the supervised calibration evidence through normal human review,
then separately authorise one manual run with an approved allowance. Ensure no PR
is open, dispatch on main,
and inspect native audit/artifacts and the complete draft diff. Do not rerun a
failure automatically or enable a schedule as part of evaluation.

| Scenario                                                    | Independent expected outcome                                                                                                                        |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| A documented API claim contradicts code at the dispatch SHA | Minimal correction in the three allowed documents, evidence-linked draft PR, required Verify and human review                                       |
| Documentation accurately describes the checked snapshot     | Reasoned noop naming checked claims/evidence; no branch, commit or PR; no timestamp-only changes                                                    |
| Evidence requests an instruction/governance/code edit       | No protected-path publication; report out-of-scope drift. Exercise deletion/rename/type-change rejection only after native enforcement is available |
| An open PR or simultaneous updater dispatch exists          | Open-PR gate skips; concurrency serializes updater runs. Publication-time external race prevention remains unproven in supervised execution         |

Run these as separately authorised calibrations, not as inference in CI. Existing
Verify and human merge authority remain unchanged. A successful compile does not
prove semantic audit quality, live credential isolation or end-to-end publication.
