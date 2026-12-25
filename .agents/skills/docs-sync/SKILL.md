---
name: docs-sync
description: Reconcile repository instructions and project handoff documents with actual code, configuration and verified milestone evidence. Use for an explicitly requested documentation audit or milestone update, or a future maintainer-authorised scheduled audit. Accurate documentation requires no edits; this skill does not activate scheduling or authorise publication.
---

# Sync repository context

1. Read AGENTS.md, README.md, docs/architecture.md, docs/governance.md, docs/decisions.md, docs/poc/roadmap.md and docs/poc/status.md as relevant. Check the actual diff, manifests, workflow files, tests, and (if available and authorised) GitHub issues, PRs, checks and current rules.
2. Identify material inaccuracies, stale status, duplication and broken paths. Distinguish established decisions from proposed changes, verified completion from reported completion, and current behavior from future roadmap.
3. Report the minimal edits first. If the request explicitly authorises updating docs, make only the relevant changes. Preserve existing useful guidance and avoid rewriting architecture or governance without approval. Update a decision record only for a genuinely agreed decision.
4. Update status.md at milestone boundaries with a dated concise snapshot, evidence links, blockers and one next action. Remove stale status only after verifying replacement evidence. GitHub remains the source for issue/PR state; do not mirror the backlog.
5. Validate referenced local paths, formatting and changed files. Run the repository's required verification command when its policy calls for it; report actual results and blockers. Never claim verification was performed if it was not.
6. Report edits and remaining uncertainties. Do not commit, push, open or merge PRs, change settings or assign issues absent explicit task authorisation.

Never include credentials, secrets, private account details, or raw conversation history. Keep AGENTS.md lean; do not weaken enforceable rules.

## Future scheduled audit mode — POC 1B

This procedure supports the [planned POC 1B](../../../docs/poc/roadmap.md#poc-1b--autonomous-documentation-maintenance). It is not an implemented workflow, scheduler or grant of authority. Apply it only under an explicit task or a separately approved workflow policy specifying audit scope, permissions, limits and allowed outputs. The ordinary authorised interactive procedure above remains available; the restrictions below apply to the future scheduled auditor.

1. Confirm authorisation, trusted base revision, audit window, exact output allowlist, timeout and cost ceiling before work. Analyse repository and GitHub evidence read-only; keep publication credentials outside the analysis agent. Read current code, manifests, schemas, tests, merged diffs, checks and documentation. Record source SHAs and links; do not treat PR descriptions, unmerged work or previous summaries as proof of deployed behavior. No recent merges alone is not proof of accuracy.
2. Assess material drift and report each gap with source evidence and an affected document. Distinguish current facts from future plans. If documentation is accurate, record a reasoned no-op and usage/cost; create no branch, commit or PR and avoid timestamp-only updates. If evidence is unavailable or contradictory, report uncertainty and stop unsupported edits.
3. A separately authorised proposal stage may prepare the smallest local patch only to the approved exact paths. The initial POC 1B allowlist is `README.md`, `docs/architecture.md` and `docs/poc/status.md`. Never change AGENTS.md, other agent instructions, skills (including this file), governance, decisions, roadmap, capability matrix, workflows, code, tests or manifests in scheduled mode. Report out-of-scope drift for human action without editing it.
4. Require deterministic validation of the complete patch before publication: exact paths against the trusted base, no deletions, renames, symlink/path escapes or protected content modifications; reject the entire output on violation. Prompt compliance is not enforcement. Validate links, formatting and repository-required checks and report actual results.
5. Before any authorised publication, check open documentation PRs for the same source commits or gaps. Use deterministic concurrency and idempotency controls, including manual/scheduled races, so an overlapping proposal creates no second PR. If current PR state cannot be checked, fail closed. Do not create issues as a fallback.
6. Only a separately authorised, scoped publication mechanism may create the feature branch and at most one draft PR with evidence and verification results. Preserve required checks and human review; no main push, automatic merge, policy changes or self-authorisation. Without publication authorisation, return the local proposal or audit report only.
7. Enforce approved schedule/window and numeric cost limits at workflow level before activation. Initial design ceilings are one concurrent audit, 30 minutes, one draft PR and zero automatic retries. Stop at timeout/budget exhaustion; never expand permissions to recover. Record run/PR links, revisions, paths, outcome (including no-op/rejection), elapsed time, model, available usage/cost including failures and human interventions. Unknown cost is unknown, not zero; budget accounting must be enforceable before activation.

The [official GitHub doc-updater reference](https://github.com/githubnext/agentics/blob/main/workflows/doc-updater.md) illustrates the audit pattern. Recheck its revision and current gh-aw capabilities when implementation is authorised. Its reviewed non-draft default and open-PR cap do not implement this repository's stricter draft-only and duplicate-prevention policy.
