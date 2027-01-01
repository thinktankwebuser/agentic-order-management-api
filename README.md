# Order Management API

A minimal REST API and engineering harness for an autonomous software engineering POC. Uses Fastify, strict TypeScript, JSON Schema, OpenAPI 3, and an in-memory repository.

**Case study:** [Agentic Software Engineering with GitHub](docs/agentic-software-engineering.md) — how we used cloud agents, independent verification and human approvals to deliver and operate software.

## Requirements and quick start

Node.js 26 LTS is the supported runtime for local development and CI. `.nvmrc` selects Node 26 when using nvm. Use npm 11 (>=11 <12); npm 12 requires a separate reviewed policy change. The repository enables strict engine checks, so other Node or npm major versions are rejected during installation. Check `node --version` and `npm --version` before installing dependencies.

```sh
npm ci
npm run verify
npm start
```

`verify` runs lint, formatting checks, typechecking, unit/integration tests, and a production build, stopping on the first failure. `start` runs that build. Use `npm run dev` for a watch-mode development server.

The server defaults to `127.0.0.1:3000`. Set `HOST` and `PORT` to override; `PORT` must be 1–65535. SIGINT/SIGTERM close the server gracefully. Production mode emits structured Fastify logs and sanitizes unexpected HTTP errors.

## HTTP contract

| Endpoint                  | Success                               | Failure                                                                                   |
| ------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------- |
| `GET /health`             | `200 {"status":"ok"}`                 | —                                                                                         |
| `POST /orders`            | `201` order; `Location: /orders/{id}` | `400` invalid JSON/body, `413` body over 64 KiB, `415` unsupported media type             |
| `GET /orders`             | `200 {"orders":[...]}`                | `400` invalid or unknown query parameters                                                 |
| `GET /orders/summary`     | `200` status counts                   | `400` query parameters                                                                    |
| `GET /orders/:id`         | `200` order                           | `400` malformed UUID, `404` unknown UUID                                                  |
| `POST /orders/:id/cancel` | `200` cancelled order                 | `400` malformed UUID, body or query parameters; `404` unknown UUID; `409` shipped order   |
| `POST /orders/:id/ship`   | `200` shipped order                   | `400` malformed UUID, body or query parameters; `404` unknown UUID; `409` cancelled order |
| `GET /openapi.json`       | `200` generated OpenAPI document      | —                                                                                         |

Unexpected application errors return `500` with a generic message. Errors use `{ "statusCode": 400, "error": "Bad Request", "message": "..." }`. Health is process liveness; storage is local memory.

```sh
curl -i http://127.0.0.1:3000/health
curl -i -X POST http://127.0.0.1:3000/orders \
  -H 'Content-Type: application/json' \
  -d '{"items":[{"sku":"SKU-001","quantity":2}]}'
curl -i http://127.0.0.1:3000/orders
curl -i http://127.0.0.1:3000/orders/summary
curl -i 'http://127.0.0.1:3000/orders?status=SHIPPED'
curl -i http://127.0.0.1:3000/orders/REPLACE_WITH_RETURNED_UUID
curl -i -X POST http://127.0.0.1:3000/orders/REPLACE_WITH_RETURNED_UUID/ship
curl -i -X POST http://127.0.0.1:3000/orders/REPLACE_WITH_RETURNED_UUID/cancel
```

An order contains a generated UUID `id`, `items`, a `PENDING`, `CANCELLED`, or `SHIPPED` status, and an ISO 8601 UTC `createdAt` timestamp. Cancelling a pending order persists `CANCELLED`; shipping a pending order persists `SHIPPED`. Both transitions preserve the order's ID, items, and creation timestamp, and repeating the same transition returns the unchanged order. Shipping a cancelled order and cancelling a shipped order return `409` without changing the order. UUID lookup, cancellation, and shipping are case-insensitive; the returned ID retains its original representation. Cancellation and shipping accept no body or query parameters; empty chunked request framing is allowed, but any body content is rejected. Requests accept only `items`, with 1–100 entries. Each item has only a nonblank SKU (1–128 characters) and a positive safe integer quantity. Numeric strings, fractional quantities, and extra properties are rejected. Repeated SKUs remain separate items. No inventory or SKU lookup is performed.

Listing returns orders in the current instance in insertion order, oldest first; an empty instance or a filter with no matches returns `{"orders":[]}`. The optional `status` query selects exactly one of `PENDING`, `SHIPPED`, or `CANCELLED`, matching the current status case-sensitively. Blank, repeated, unsupported, or unknown query parameters are rejected. There are no other filters, sorting options, or pagination.

The read-only summary returns current counts for every status, for example `{"counts":{"PENDING":0,"SHIPPED":0,"CANCELLED":0}}` on a fresh instance. It accepts no query parameters.

## Development commands

| Command                | Purpose                                          |
| ---------------------- | ------------------------------------------------ |
| `npm run lint`         | ESLint with type-aware rules and zero warnings   |
| `npm run format`       | Apply Prettier                                   |
| `npm run format:check` | Check formatting                                 |
| `npm run typecheck`    | Strict check of source, tests, and Vitest config |
| `npm run test`         | Vitest unit and HTTP integration tests           |
| `npm run build`        | Compile production source into dist/             |
| `npm run verify`       | All required quality checks                      |

GitHub Actions runs `npm ci` and `npm run verify` for pull requests and pushes to `main`, with read-only repository permissions and no configured secrets. No remote repository is required to run locally.

[Copilot Setup Steps](.github/workflows/copilot-setup-steps.yml) prepares Copilot cloud agent sessions that run on GitHub Actions by selecting Node.js 26, checking npm 11, and running `npm ci`. It validates changes to the setup workflow, package manifests, `.npmrc`, or `.nvmrc` in pull requests and pushes to `main`. Once merged into the default branch, it also supports manual runs from the Actions tab and preparation before agent tasks. Cloud-sandbox sessions do not use this workflow.

Setup installs dependencies; the existing Verify workflow runs `npm run verify` and remains the required correctness check before human review and merging. Setup uses read-only repository permissions, no configured secrets, and checkout without persisted credentials. Runtime upgrades must keep this workflow, CI, `.nvmrc`, and the package engine policy aligned.

## Advisory ticket assessment

POC 1 adds a manually dispatched [Ticket Assessment](.github/workflows/ticket-assessment.md)
Agentic Workflow. It evaluates issue completeness, ambiguity and risk, then records
a structured Actions artifact for maintainer review. It cannot authorize work,
assign Copilot, post comments or change repository settings. The first authorized
[manual calibration](docs/poc/calibration-review.md) matched its independent expected
result. The context reader binds permitted issue/file reads to trusted workflow
inputs; see the [assessment policy and evaluation procedure](docs/poc/ticket-assessment.md)
before any separately authorized billable evaluation. Verify remains the required
application quality gate; assessment configuration has compile and inference-free Docker startup checks.
The [startup investigation](docs/poc/calibration-review.md#corrected-reader-startup-failure)
records the startup failure and runtime correction. The corrected positive and
three negative evaluations are recorded in [calibration results](docs/poc/calibration-results.md).

[Ticket Admission](.github/workflows/ticket-admission.yml) adds a separate manual,
read-only deterministic gate with verified maintainer and issue-revision binding.
It defaults to dry-run decisions, with no dispatch credentials loaded by the
read-only job. A separately approved live dispatch additionally requires the
activation variable and the protected `copilot-assignment` environment with its
own credential. Live execution has not been authorized or activated by this change.
See [admission design and activation boundaries](docs/poc/admission.md).
Informational PR references require a separate maintainer-confirmed metadata digest;
closing links, previous assignments and ambiguous references remain blocked.
After one assignment POST, confirmation uses up to three read-only issue reads,
two seconds apart, matching the verified Copilot bot node ID and type independently
of GitHub’s returned login. Ambiguous POST responses are reconciled the same way;
unconfirmed outcomes retain the reservation and require human review, never another POST. The completed supervised experiment and its confirmation
defect are recorded in [project status](docs/poc/status.md).

## Independent acceptance — POC 2

POC 2 used native Copilot code review as independent AI review; automatic reviews remain unconfigured. One manual [Cancellation Acceptance workflow](.github/workflows/cancellation-acceptance.yml) runs maintainer-controlled HTTP tests from main against an explicitly verified PR head SHA, using Node's built-in test runner with no new framework or configured secrets. The [cancellation contract, defective control and execution procedure](docs/poc/cancellation-acceptance.md) define the completed experiment, and [calibration evidence](docs/poc/poc2-calibration-results.md) records the repaired candidate, stale-revision rejection and defective-control result. Cancellation is implemented by the API and passes this acceptance suite; the suite remains separate from Verify. Human review must compare acceptance and review evidence with the current PR head before merging; no new automatic merge gate is configured.

## Documentation maintenance — POC 1B

The manual-only [Documentation Updater](.github/workflows/doc-updater.md) adapts
GitHub Agentics' doc-updater: evidence-based review produces a reasoned no-op or
one draft PR limited to README.md, docs/architecture.md and docs/poc/status.md.
It reuses gh-aw security, concurrency and safe outputs. Execution remains gated
off; no schedule or billable evaluation is activated. See the [controls,
limitations and activation blockers](docs/poc/documentation-maintenance.md).
Existing Verify and human review remain required.

## Non-production deployment foundation

POC 4 adds a disabled, manual GitHub Actions deployment using Kamal, Docker and
GHCR. A separately approved single VM is accessible through SSH only. Exact image
digests, maintainer-controlled HTTP smoke tests and one rollback to the last verified
release support a later software-recovery experiment with disposable in-memory data. Human
environment approval is required; no server or deployment is activated by this
foundation. See [provisioning, credentials and the controlled demonstration](docs/poc/deployment.md).

## Application boundaries

Orders disappear on restart and are isolated per application instance. Memory use grows with created orders, and listing returns the entire unpaginated collection; this repository is for a single-process POC. Authentication, authorization, durable storage, pagination, and production deployment are outside the current scope. The non-production foundation above requires a trusted SSH boundary; no public API access is enabled.

See [architecture](docs/architecture.md), [governance](docs/governance.md), and [agent instructions](AGENTS.md).
