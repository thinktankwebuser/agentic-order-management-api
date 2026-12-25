---
name: docs-sync
description: Reconcile repository instructions and project handoff documents with actual code, configuration and verified milestone evidence. Use for an explicitly requested documentation audit or update after a milestone; not for automatically rewriting docs on every change.
---

# Sync repository context

1. Read AGENTS.md, README.md, docs/architecture.md, docs/governance.md, docs/decisions.md, docs/poc/roadmap.md and docs/poc/status.md as relevant. Check the actual diff, manifests, workflow files, tests, and (if available and authorised) GitHub issues, PRs, checks and current rules.
2. Identify material inaccuracies, stale status, duplication and broken paths. Distinguish established decisions from proposed changes, verified completion from reported completion, and current behavior from future roadmap.
3. Report the minimal edits first. If the request explicitly authorises updating docs, make only the relevant changes. Preserve existing useful guidance and avoid rewriting architecture or governance without approval. Update a decision record only for a genuinely agreed decision.
4. Update status.md at milestone boundaries with a dated concise snapshot, evidence links, blockers and one next action. Remove stale status only after verifying replacement evidence. GitHub remains the source for issue/PR state; do not mirror the backlog.
5. Validate referenced local paths, formatting and changed files. Run the repository's required verification command when its policy calls for it; report actual results and blockers. Never claim verification was performed if it was not.
6. Report edits and remaining uncertainties. Do not commit, push, open or merge PRs, change settings or assign issues absent explicit task authorisation.

Never include credentials, secrets, private account details, or raw conversation history. Keep AGENTS.md lean; do not weaken enforceable rules.
