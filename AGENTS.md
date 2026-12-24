# Repository instructions

- Keep changes small and scoped to the ticket's acceptance criteria.
- Use strict TypeScript, Fastify JSON Schemas, and npm. Keep package-lock.json in sync with dependency changes.
- Put HTTP validation and status handling in src/app.ts, contract schemas in src/schemas.ts, order construction in src/orders.ts, and storage behind OrderRepository.
- Add unit tests for domain/storage behavior and integration tests through Fastify inject for HTTP behavior. Close app instances after tests.
- Run npm ci and npm run verify before reporting completion. Report actual command results and any blockers; never claim unexecuted checks passed.
- Update README and architecture docs when behavior or design changes.
- Do not add listing, cancellation, persistence infrastructure, cloud services, Docker, orchestration, or new layers without an explicit ticket.
- Never commit credentials, suppress failing checks, create remote repositories, or push without explicit authorization.
- See docs/governance.md for the lightweight change and review process.
