# Architecture

## Request flow

`HTTP → Fastify JSON Schema validation → route handler → order construction / repository → schema serialization`

- `src/app.ts` builds an application without opening a socket. Each instance gets its own repository unless injected. It registers routes, OpenAPI generation, body limits, validation options, and unexpected-error handling.
- `src/schemas.ts` is the HTTP contract. TypeScript request/order types derive from these schemas with json-schema-to-ts. Schemas reject extra fields and disable coercion, so malformed input is rejected instead of rewritten.
- `src/orders.ts` constructs a pending order with a UUID and UTC timestamp after boundary validation. There is no service layer because there is no multi-step business workflow.
- `src/repository.ts` exposes save, findById, findAll, cancelById, and shipById. Its Map implementation clones inputs and outputs, including collection results, and performs pending-to-cancelled or pending-to-shipped transitions without changing insertion order. UUID keys are normalized to lowercase, repeated transitions leave the stored representation unchanged, and opposing transitions preserve the existing terminal status. Promise-based methods permit a later asynchronous adapter without changing the HTTP interface.
- `src/server.ts` owns process configuration, socket startup, logging, and signal handling. The library app factory stays suitable for Fastify inject tests.

The same route schemas generate OpenAPI 3.0.3 at `/openapi.json`; no hand-maintained duplicate specification or Swagger UI dependency is needed. Response schemas control the public representation. Unexpected failures are logged server-side and returned as a generic 500 response.

## Deliberate limits

The default request body limit is 64 KiB, with at most 100 items per order. Quantities fit JavaScript's safe integer range. UUID syntax is checked before the lookup ID is normalized to lowercase for the repository; the stored order is unchanged. POST responds only after save resolves; a failed save cannot produce a successful response.

`GET /orders` returns orders from the instance in insertion order, oldest first, in an `orders` array. Its optional, single `status` query selects orders with the exact current `PENDING`, `SHIPPED`, or `CANCELLED` status; invalid, repeated, and unknown parameters are rejected. The handler filters the repository's collection copy without changing stored orders. There are no other filters, sorting options, or pagination. `POST /orders/:id/cancel` changes `PENDING` to `CANCELLED`; `POST /orders/:id/ship` changes `PENDING` to `SHIPPED`. Both return the complete order, are idempotent for a repeated matching transition, preserve ID, items, and creation timestamp, and do not affect peer orders. Cancellation of a shipped order or shipping of a cancelled order returns 409 and leaves the order unchanged. These endpoints reject non-empty bodies and all query parameters while accepting empty chunked framing. The repository is neither durable nor shared between processes. It has no eviction policy, and listing copies the entire collection, so a long-running public service would need explicitly scoped persistence/capacity work. No database, dependency injection framework, event bus, generic controller layer, or orchestration is introduced.

`GET /orders/summary` reads the repository snapshot and returns counts for `PENDING`, `SHIPPED`, and `CANCELLED`, including zero counts. It rejects query parameters and does not change stored orders. Like listing, it copies the entire collection.

## Verification strategy

Unit tests cover order metadata, defensive copies, collection ordering, transition idempotency/conflicts, unknown IDs, and repository instance isolation. Integration tests exercise real Fastify validation and serialization through inject, including create/read and persisted shipping, filtered collection and summary reads, query rejection, invalid input, malformed JSON, media types, payload limits, missing orders, generated OpenAPI, and sanitized repository failures. Loopback HTTP tests verify chunked cancellation bodies; the candidate integration suite also checks empty and non-empty chunked shipping requests. CI runs the same verification command as local development. Tests need no external network or services after dependencies are installed.

## Copilot environment preparation

`.github/workflows/copilot-setup-steps.yml` provides the single `copilot-setup-steps` job for Copilot cloud agent sessions running on GitHub Actions. A standard Ubuntu runner checks out the repository without persisted credentials, selects Node.js 26, checks npm 11, and installs locked dependencies with `npm ci`. The workflow uses read-only repository permissions and no configured secrets.

Path-filtered pull request and main-push triggers validate changes to the setup workflow, package manifests, `.npmrc`, and `.nvmrc`; manual dispatch is available after the file reaches the default branch. Copilot uses the setup before Actions-backed tasks, while cloud-sandbox sessions use a separate environment. The setup job prepares dependencies and does not run `npm run verify`; the existing Verify workflow remains the required quality gate, followed by human review. A successful setup validation does not verify an actual agent task. Runtime upgrades must keep both workflows and the repository's Node/npm requirements aligned.

## Advisory assessment outside the API

POC 1's Ticket Assessment uses gh-aw Markdown and generated lock YAML. Only manual
dispatch launches the read-only analysis agent. It reads the selected issue and
repository context through one read-only MCP Script. The handler fixes the repository,
dispatched issue and full workflow commit outside model control, permitting only
an exact document list. Generic GitHub MCP, shell access and repository mutations
are unavailable. The host-side handler is trusted code: only bounded GitHub GETs
with a read-only job token are permitted; issue content cannot supply URLs or refs. Issue text is untrusted input. A separate fresh-checkout
job runs `.github/scripts/record-assessment.ts` on Node 26 without installing npm
dependencies. It validates structured findings, rechecks the issue timestamp and
derives risk/recommendation from the [explicit assessment policy](poc/ticket-assessment.md).
Only an Actions artifact and a fixed-format summary are produced. No model output
authorizes work or reaches application execution.

The existing npm verification includes recorder typechecks and focused policy and
workflow boundary tests, including mocked execution of the actual context handler. Assessment Configuration independently recompiles with a
checksum-pinned gh-aw v1.4.8 compiler and checks generated-file drift, using the
supported action override for SHA-pinned v1.4.9 runtime scripts. This avoids changing
model routing, containers or the reader contract to fix transport startup. A separate
read-only job starts the actual compiled reader with that runtime and probes health,
authentication, tool discovery and rejected paths from a Docker bridge container.
It has no inference credential and uses an unusable API-token placeholder; it does
not fetch issue/file evidence or dispatch an assessment.
The compiled framework adds sandbox, detection, OIDC and audit infrastructure to
Actions; it adds no API layers or application infrastructure. Authentication,
billing and semantic assessment quality require separate manual evaluation before
any automatic triggering or dispatcher is considered.

The [first calibration review](poc/calibration-review.md) records the positive result,
repository-scope/revision correction and material telemetry limits. Per-read refs
in the original run are redacted; its workflow SHA is provenance, not proof of each
read revision. The corrected reader enforces future reads in code. The first corrected-reader reassessment failed before inference because the pinned
runtime reported loopback readiness while the Docker bridge endpoint was unreachable. The merged runtime correction keeps
listeners restricted to loopback and the Docker bridge, with readiness on both.
The corrected positive and three [negative calibrations](poc/calibration-results.md)
subsequently succeeded; this is supervised evidence, not general assurance.

## Deterministic admission outside analysis

`.github/scripts/admit-ticket.ts` reuses the recorder policy, verifies API run and
artifact provenance, current issue revision, maintainer identity/permission and
bounded execution history. A fixed-repository GraphQL query reads assignment,
connection and cross-reference events with complete bounded pagination. Closing
links and prior execution are blocked. Only merged, human-authored, non-closing
same-repository references can be confirmed informational by the verified maintainer,
using a digest bound to current issue/main and exact PR metadata. This is human
diff review, not semantic classification by a model or a PR's own text. The
assignment adapter re-reads this history before reserving. The separate manual Ticket Admission workflow uses only
read permissions and per-issue concurrency; its active job never loads inference or assignment
credentials. Dry-run output binds the actor, digest, assessed commit and run.
The separate assignment job requires an explicit live input, the exact repository
variable `LIVE_ASSIGNMENT_ENABLED=true` and the `copilot-assignment` environment.
Configure that environment with maintainer approval, main-only access and its own
dispatch credential before separately authorizing activation. The code also
requires the explicit live input and runtime activation. Both default to disabled.
The existing one-shot
adapter reserves the issue before any assignment attempt and retains reservations
on uncertain outcomes. After exactly one POST, including a timeout, non-success
response or malformed response, assignment confirmation reads the exact issue up to
three times, two seconds apart. Each API request has a 15-second timeout. Persisted
REST assignee bot type and node ID must match the bot verified by GraphQL eligibility;
the issue number must also match. No second assignment POST is attempted. Exhaustion
requires manual reconciliation with the reservation intact. Allowlisted diagnostics
record HTTP status/request ID, response shape and confirmation booleans; credentials,
issue text and raw error/response bodies are not logged. This mitigates immediate-response
uncertainty without claiming to explain the unretained historical POST responses.
No new dependencies, application layers or automatic issue
triggers are added. See [admission policy](poc/admission.md) for eligibility,
credential requirements, limitations and separately authorized activation gates.

## Independent HTTP acceptance outside candidate tests

POC 2 added one manually dispatched `cancellation-acceptance.yml` workflow and a cancellation-specific Node built-in HTTP test file. A read-only metadata job validates the open same-repository PR and full head SHA. A separate execution job checks out the trusted dispatch main revision and exact candidate revision into separate directories, installs/builds the candidate and runs the trusted tests against a real server. No candidate source/schema is imported into acceptance assertions. Checkout credentials are not persisted, no configured secrets are used, and candidate commands receive no token environment. Tests terminate the child server; job and request timeouts bound execution.

Native Copilot review supplied advisory AI feedback; existing Verify supplies candidate-owned regression checks. Neither is duplicated. The [experiment procedure](poc/cancellation-acceptance.md) defines cancellation requirements, a response-only defective control, manual exact-head merge review and limits of same-runner/public-test isolation. [PR #20 calibration evidence](poc/poc2-calibration-results.md) records the implemented cancellation feature, human-triggered repair and final merge. The workflow does not dispatch agents, activate automatic reviews or add a required acceptance status check. POC 3's separate automatic-repair experiment is recorded in [its calibration evidence](poc/poc3-calibration-results.md); POC 1B's manual updater foundation is implemented and remains gated off after a successful supervised drift-correction run; accurate-documentation no-op and unattended operation remain unverified.

## Documentation maintenance outside the API

POC 1B's manual-only `doc-updater.md` reuses the existing compiler/runtime and
configuration CI. Read-only repository analysis is separated from native draft-PR
publication, whose exclusive file allowlist contains only README.md,
docs/architecture.md and docs/poc/status.md. Native no-op, threat detection,
workflow concurrency and an open-PR activation check replace custom orchestration.
A separate disabled-by-default activation condition prevents inference until
approved; there is no scheduled trigger. [Policy gaps and evaluation expectations](poc/documentation-maintenance.md)
remain explicit, including modify-only patch restrictions and publication-time
duplicate races that the native controls do not fully enforce. No API behavior,
application dependency, admission mechanism or merge authority changes.

## POC 4 deployment foundation

The manual, disabled-by-default Deploy Non-production workflow builds an exact main
revision (or the explicit POC 2 cancellation control) using a trusted Dockerfile,
publishes to GHCR and passes the immutable digest to a separate human-approved job.
Only the protected `poc4-nonproduction` job has an SSH key. It uses trusted main
Kamal configuration and smoke assertions, a short-lived package-read token and strict
host verification; no candidate checkout, agent or application receives that key.

The existing non-production ARM64 VM runs Docker and Kamal's proxy bound to loopback, with
provider firewall protection and HTTP verification through an SSH tunnel. Native
Kamal app boot/rollback and Actions concurrency avoid an orchestration layer. A small
host record tracks the last HTTP-verified commit and image digest. A failed candidate
gets one rollback attempt, followed by image identity and HTTP recovery checks;
the failed candidate's workflow remains failed. Automatic pruning is omitted to
retain the recovery image/container. Initial bootstrap has no known-good fallback.

The runtime remains a single, unauthenticated in-memory API using synthetic data.
Deployments and rollback can lose all orders; software rollback is not data recovery.
[Deployment procedure and limitations](poc/deployment.md) document provisioning,
credential isolation, human approval and the existing defective cancellation control.
Native ARM64 GitHub-hosted runners build the single-platform image and run container
configuration CI without deployment credentials;
no remote deployment or rollback has yet been demonstrated.
