# Lightweight governance

## Ticket contract

Each change should state the problem, permitted scope, acceptance criteria, and verification expected. Agents should inspect existing code first, implement the smallest coherent change, and stop expansion into unrelated features. Listing and cancellation require subsequent explicit tickets.

## Definition of done

- Acceptance criteria are covered by working code and appropriate unit/integration tests.
- `npm ci` and `npm run verify` pass, with exact results reported. Blocked or failed checks remain visible.
- Contract and operational changes are reflected in README and architecture documentation.
- Dependency changes include the npm-generated lockfile and an explanation of need.
- A human reviewer approves merging. The implementation agent does not bypass review or disable checks.

## Review and decisions

Use small pull requests with a clear problem statement, resulting behavior, validation results, and remaining limitations. Review correctness, scope, input/error contracts, dependency impact, and test relevance. Record meaningful architectural tradeoffs in architecture.md; create a separate decision record only when the decision needs more detail.

CI is a repeatable technical gate, not proof of every production property. Configure a required Verify status check and human review on main when a remote repository is explicitly created later. This foundation does not create a remote or configure branch protection.

## Security and operations

Do not place secrets in source, fixtures, logs, or Actions configuration. Use pull_request (not pull_request_target) for PR checks, read-only workflow permissions, and checkout without persisted credentials. The explicitly authorized POC 4 foundation scopes package publication to its isolated build job and SSH deployment credentials to a separate human-approved environment job. Deployment stays disabled pending separate provisioning and execution authorization; see [the deployment procedure](poc/deployment.md). Other workflows retain their existing permissions and governance.

Report suspected vulnerabilities privately to the repository owner; provide reproduction details without posting credentials. Dependency updates should be scoped, reviewed, and verified with a regenerated lockfile. Before deployment, explicitly address access control, durable storage, capacity limits, and operational requirements in separate tickets.
