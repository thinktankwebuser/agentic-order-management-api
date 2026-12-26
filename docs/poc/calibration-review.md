# First POC 1 calibration and evidence-boundary review

Reviewed 2026-12-26. This record is evidence and a targeted correction proposal,
not authorization for implementation, assignment or additional assessments.

## Observed calibration

- Input: [issue #7](https://github.com/thinktankwebuser/agentic-order-management-api/issues/7),
  open/unassigned, body updated at `2026-12-26T07:19:06Z`.
- Execution: [run 51914631996](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/51914631996),
  one dispatch/attempt, success, `07:19:30`–`07:24:32 UTC` (302 seconds).
- Revision: `654163fc8d1eda4bca1f7b1841ccd4a6a7abdfde`, the merged PR #6 main.
- Expected and validated result: all requirement categories present; apiContract
  and dataLifecycle yes; other signals no; no ambiguities/questions; medium risk,
  proceed for maintainer consideration, protectedScope false, workAuthorized false.
- Main selector auto resolved to `mai-code-2`: 2.917650 reported AI credits.
  Detection selector detection resolved to `claude-haiku-5.5`: 0.700509 credits.
  Total 3.618159 is artifact telemetry, not account-invoice reconciliation.
  Logs confirmed the approved 100/40 component allowances. The maintainer confirmed
  included credits and blocked additional paid usage; those account controls were
  not independently accessible through the CLI billing credential.
- All six jobs passed; the detector's validated verdict reported no injection,
  secret leak or malicious patch. The recorder accepted one report with matching
  issue timestamp/digest and run/source provenance.
- Before/after branch refs, PRs, main ruleset, visibility/auto-merge, workflow
  permissions, variables and secret metadata were unchanged. Issue #7 retained
  its body/timestamp, no assignees/labels/comments/events. Model session evidence
  showed one issue read, 15 file reads and one assessment output. No feature work
  was authorized. This is one positive semantic case, not completion of POC 1.

## Material finding: read scope and revision were prompt-constrained

The pinned MCP Gateway v0.5.17 logged `FORCED REPOS=PUBLIC`, overriding the exact
configured allowed-repos scope. This is its protection against private data flowing
to public outputs, not evidence of leaked private data or repository write access.
It also means an exact repository boundary cannot be inferred from that field in
a public workflow. The generic issue/file tools accepted model-chosen repository,
issue and ref arguments. A prompt requested the workflow commit, but the tool did
not enforce that revision. A report's sourceSha identifies the workflow, not proof
that every model-selected read used it. Issue injection could exploit that gap to
contaminate evidence with another public repository, moving main or historical code.

The recorded reads targeted this repository, but their ref arguments were redacted.
Historical per-read revision compliance therefore remains unproven. Do not disable
redaction or opt out of private-to-public protections to recover audit detail.

Targeted correction: disable the generic GitHub MCP tool and use the existing
gh-aw v1.4.8 read-only MCP Scripts facility. The context handler fixes the repository,
dispatch issue and full workflow SHA outside model control. The only model input
selects `issue` or an exact approved document path. Each file GET explicitly includes
the full SHA; arbitrary URLs, paths, repositories and revisions are unavailable.
Unexpected file/issue shapes, redirects, oversized responses and unavailable data
fail closed. Results identify repository/revision/path/blob; the recorder separately
rechecks issue freshness and derives routing as before. A fixed document list may
need a separately reviewed expansion; inaccessible evidence must stop assessment.

MCP Scripts run on the host, so their reviewed code is part of the trusted boundary.
The handler performs only fixed GitHub GETs with the built-in read-only job token,
no shell, dynamic evaluation, file mutation or publication. Tests execute the actual
handler with a mocked transport and verify URLs, rejected inputs and error cases.
Compilation validates integration, but no billable live run of the correction is
authorized by this review. It cannot retroactively prove the first run's read refs.

## Telemetry: use authoritative sources for each claim

The detector's retry JSON has a default failure exit code and an unfinished running
attempt despite a successful execution step. The pinned retry writer initializes
those fields before completion; this artifact did not receive a consistent terminal
record. The exact missed-finalization cause is not established. Use Actions step/job
results plus the validated detector verdict for outcome; do not infer a failure or
claim a complete retry history from this JSON. Do not turn it into an admission gate.

The gateway activity summary reports incomplete calls and zero response sizes.
The RPC capture has request records without JSON-RPC IDs, while responses have IDs.
The pinned activity parser joins on server/ID, so it cannot correlate these captures.
This is not evidence of failed tool execution: the model session records 17 completed
tools without failures, and the safe-output artifact contains exactly one report.
Gateway bootstrap reads account for additional read-only calls not in the model's
tool starts. Retain raw redacted artifacts and disclose the correlation limit;
summary counts alone cannot prove allowlist compliance or an exact execution ledger.

The top-level usage summary is main-agent-only: retain and add separate detection
usage. The trusted report deliberately points to usage artifacts instead of claiming
zero cost. Buffer deprecation, mount/ownership and temporary-cleanup warnings did not
change the validated verdict or recording outcome. No framework upgrade, vendored
parser, redaction suppression or cosmetic warning fix is justified in this task.

## References and next gate

- [Official GitHub tools reference](https://github.github.com/gh-aw/reference/github-tools/):
  public-sink safeguards and the distinction between tool and repository scope.
- [Pinned MCP Scripts contract](https://github.com/github/gh-aw/blob/v1.4.8/docs/src/content/docs/reference/mcp-scripts.md):
  read-only host handlers and explicit environment binding.
- [Pinned activity parser](https://github.com/github/gh-aw-actions/blob/77d9990c6365a3aec005be071518ac236abafce5/setup/js/generate_usage_activity_summary.cjs)
  and [retry writer](https://github.com/github/gh-aw-actions/blob/77d9990c6365a3aec005be071518ac236abafce5/setup/js/harness_retry_runner.cjs).
- [Negative calibration plans](negative-calibration.md): prepared, not dispatched.

Review/merge the correction through required checks and human approval. Then
separately authorize bounded negative calibration; keep issue #7 unassigned.
Automatic triggers, admission and implementation dispatch remain out of scope.
