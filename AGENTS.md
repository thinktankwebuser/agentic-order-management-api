# Repository instructions

- Keep changes small and scoped to the ticket's acceptance criteria.
- Use Node.js 26 LTS and npm 11 (>=11 <12), matching package.json and CI. With nvm, run nvm install and nvm use from the repository root. Check node --version and npm --version before installation; report a missing supported runtime as a blocker rather than claiming compatibility.
- Use strict TypeScript, Fastify JSON Schemas, and npm. Keep package-lock.json in sync with dependency changes.
- Put HTTP validation and status handling in src/app.ts, contract schemas in src/schemas.ts, order construction in src/orders.ts, and storage behind OrderRepository.
- Add unit tests for domain/storage behavior and integration tests through Fastify inject for HTTP behavior. Close app instances after tests.
- Run npm ci and npm run verify before reporting completion. Report actual command results and any blockers; never claim unexecuted checks passed.
- Update README and architecture docs when behavior or design changes.
- Do not add listing, cancellation, persistence infrastructure, cloud services, Docker, orchestration, or new layers without an explicit ticket.
- Never commit credentials or suppress failing checks. Do not create remote repositories without explicit authorization.
- When a ticket explicitly authorizes feature-branch publication or pull-request creation, push only the assigned feature branch to the existing remote and create or update the associated pull request within that scope. Otherwise, keep changes local and report them for review.
- Never push directly to main. Do not merge pull requests without explicit authorization and the human review required by docs/governance.md; never bypass required checks or branch protections.
- See docs/governance.md for the lightweight change and review process.
