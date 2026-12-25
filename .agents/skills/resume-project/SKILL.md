---
name: resume-project
description: Recover project context and reconcile the current POC milestone with Git and GitHub at the start of a new session. Use when asked to resume, orient, continue the roadmap, or report what is next; not for an isolated, explicitly scoped implementation ticket.
---

# Resume the project

This skill performs a read-only orientation. It does not grant permission to implement, publish, merge, assign a ticket, run billable agents, or modify repository settings.

1. Read root AGENTS.md and docs/poc/status.md, then docs/poc/roadmap.md and docs/decisions.md. Consult docs/poc/capability-matrix.md only when connecting work to reference evidence. Read architecture.md or governance.md when the proposed next work touches those areas.
2. Inspect the current checkout: `git status --short --branch`, `git log -5 --oneline`, `git remote -v` (avoid printing credentials embedded in a remote URL). Inspect relevant files if needed. Do not reset, pull, switch branches, or discard uncommitted work merely to orient.
3. If available and authorised, use read-only GitHub queries for the repository's main branch, relevant PRs, issues and CI checks (e.g. `gh pr list`, `gh pr view`, `gh run view`). Prefer verified status and specific evidence links. If remote access is unavailable, distinguish local evidence, last reported state and unknowns. Do not request or reveal secrets.
4. Compare the observations with status.md; report drift without silently treating a stale document as fact. Do not infer a merged PR from a successful test run. Do not assume account subscription, permissions or billing details.
5. Return a short summary:
   - Current POC and objective.
   - Last verified milestone and evidence.
   - Active work, blockers or stale status.
   - One recommended next step and why.
   - Any authorisation needed.
6. Unless the user's current prompt explicitly authorises a bounded next task, stop after the summary. Only update documentation if the user authorises it; use docs-sync for milestone updates.

Follow the repository's branch, verification, and publication rules for any separately authorised work.
