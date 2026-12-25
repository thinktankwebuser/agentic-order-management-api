# Repository instructions

- Keep changes small and scoped to the ticket's acceptance criteria.
- This repository is a governed autonomous engineering experiment, not a production order-processing system. Roadmap entries do not authorise implementation.
- For project continuation, read [current status](docs/poc/status.md), [roadmap](docs/poc/roadmap.md) and [decisions](docs/decisions.md); use the repository-local `resume-project` skill for read-only orientation. Consult the [capability matrix](docs/poc/capability-matrix.md) when designing a capability. For a scoped ticket, read only relevant context and applicable architecture/governance guidance.
- Actual code, manifests, tests, checks, permissions and maintainer-approved scope are authoritative. Report stale documentation or unavailable evidence rather than guessing. At milestone completion, suggest a concise status update with verified evidence; use `docs-sync` when that update is authorised.
- New sessions, skills and documentation do not authorise remote writes, subscription changes, merges, dispatcher credentials, issue assignment or weakening governance.
- Use Node.js 26 LTS and npm 11 (>=11 <12), matching package.json and CI. With nvm, run nvm install and nvm use from the repository root. Check node --version and npm --version before installation; report a missing supported runtime as a blocker rather than claiming compatibility.
- Use strict TypeScript, Fastify JSON Schemas, and npm. Keep package-lock.json in sync with dependency changes.
- Put HTTP validation and status handling in src/app.ts, contract schemas in src/schemas.ts, order construction in src/orders.ts, and storage behind OrderRepository.
- Add unit tests for domain/storage behavior and integration tests through Fastify inject for HTTP behavior. Close app instances after tests.
- Run npm ci and npm run verify before reporting completion. Report actual command results and any blockers; never claim unexecuted checks passed.
- Every coding task must assess documentation impact against the actual diff and report affected documents or a brief evidence-based reason that no update is needed. Update README and architecture docs when behavior or design changes; do not make cosmetic or unrelated documentation edits to satisfy this assessment.
- Do not add listing, cancellation, persistence infrastructure, cloud services, Docker, orchestration, or new layers without an explicit ticket.
- Never commit credentials or suppress failing checks. Do not create remote repositories without explicit authorization.
- When a ticket explicitly authorizes feature-branch publication or pull-request creation, push only the assigned feature branch to the existing remote and create or update the associated pull request within that scope. Otherwise, keep changes local and report them for review.
- Never push directly to main. Do not merge pull requests without explicit authorization and the human review required by docs/governance.md; never bypass required checks or branch protections.
- See docs/governance.md for the lightweight change and review process.
