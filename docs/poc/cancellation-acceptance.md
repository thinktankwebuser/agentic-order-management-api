# POC 2 — cancellation acceptance experiment

## Contract for the future feature ticket

This approved experiment design is not a cancellation implementation or assignment authorization.

- Add `POST /orders/:id/cancel`, accepting no request body or query parameters. Reject non-empty bodies and all query parameters with 400.
- A known `PENDING` order becomes `CANCELLED`. Return 200 with the complete order, preserving its ID, items and creation timestamp. Do not delete it.
- Persist the transition in the existing in-memory repository. Subsequent GET and insertion-ordered listing reflect cancellation. Other orders remain unchanged; newly created orders remain `PENDING`.
- Repeating cancellation is idempotent: 200 with the same cancelled order. Lowercase, uppercase and mixed-case UUIDs behave equivalently for cancellation and lookup.
- Unknown valid UUIDs return 404; malformed UUIDs return 400. Preserve the existing `{statusCode, error, message}` error representation.
- Generated OpenAPI documents the endpoint, 200/400/404 responses and `PENDING`/`CANCELLED` statuses. Preserve existing HTTP contracts.
- Scope: application schemas, routes, repository/domain behavior as needed, candidate-owned regression tests and relevant application documentation. Run `npm run verify`. No dependencies, workflows, trusted acceptance tests, instructions, governance, credentials, persistence, authentication, cancellation reasons/timestamps, refunds or inventory work.

## Independent acceptance

[The trusted suite](../../.github/scripts/cancellation-acceptance.ts) uses Node's built-in test runner, assertions and fetch against a real built server. It imports no candidate modules or schemas. It creates two orders, checks the full cancellation response, reads and lists stored state, repeats cancellation with UUID case variants, checks error contracts and body/query rejection, verifies isolation and new pending orders, and inspects OpenAPI. These expectations are established before the candidate implementation.

The suite lives on maintainer-reviewed main, outside the candidate's checkout and Vitest suite. Candidate edits to its own copy do not change the selected tests. Review feature diffs to keep trusted tests, workflows and other protected files out of scope. Any contract/harness correction needs a separate maintainer-reviewed change; do not adapt expectations merely to make a candidate pass. Tests are public and are independent of candidate authorship, not secret holdouts or a sandbox against intentionally malicious code running on the same runner.

## Minimal execution procedure

1. Merge this foundation through normal human review and required Verify. Manual dispatch uses a workflow that must exist on the default branch; do not run an unmerged feature-branch workflow as trusted evidence.
2. Under separate authorization, create the cancellation ticket using the contract above, and prepare a candidate. Obtain passing candidate-owned `npm run verify` evidence for its full head SHA.
3. Request native Copilot review from the PR's **Reviewers** menu. Record the review URL and reviewed commit. Reuse the existing Copilot setup; do not introduce a separate AI reviewer. Keep automatic reviews and Copilot approvals unconfigured. Review usage requires separate authorization. GitHub documents [manual review and re-review](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/use-code-review); new pushes need a fresh review.
4. From Actions, select **Cancellation Acceptance**, **Run workflow**, branch **main**. Supply `pr_number` and the exact lowercase 40-character `head_sha`. Alternatively: `gh workflow run cancellation-acceptance.yml --ref main -f pr_number=NUMBER -f head_sha=FULL_SHA`. Do not execute this example without run authorization.
5. The read-only metadata job rejects a non-open PR, a different repository, a non-main base or a mismatching head. The execution job separately checks out tests/workflow from the dispatch main SHA and candidate source at the verified full SHA. Both checkouts disable persisted credentials. Node 26/npm 11 install and build the candidate, then run only the trusted HTTP suite. It uses no configured secrets, inference/assignment credentials, write permissions or automatic triggers. The metadata token is confined to the metadata job; no token environment is supplied to candidate commands, and the server receives only HOST/PORT/NODE_ENV. Each job has a timeout and the test closes the server.
6. Record the run URL, candidate SHA, trusted main/contract SHA, TAP results, job conclusion and duration. The Actions summary contains revision and HTTP outcome; logs provide individual assertions. A skipped or failed test is not a pass. Actions retains this evidence; no artifact framework or PR comments are added.
7. Before human merge, compare the current PR head with the accepted SHA and the Copilot review's commit, inspect findings and require existing Verify. Any new commit makes previous results insufficient. The workflow does not publish a candidate-head required check: its run is attached to trusted main. Commit comparison is an explicit human merge prerequisite for this initial manual POC, not new automated enforcement. No auto-merge, reruns, repair or assignment is introduced.

Installation and application code execute as untrusted candidate code on an ephemeral standard GitHub runner with read-only checkout access and no configured secrets. This avoids privileged `pull_request_target` execution and downstream credentials. It does not prove containment against arbitrary hostile code or prevent candidate code from interfering with the local test environment. Restrict this experiment to reviewed same-repository candidates, and inspect protected-file/dependency changes before authorizing a run.

## Calibration evidence required before claiming POC 2 complete

| Candidate / event                   | Independent expected result                                                                                                                                                                                                                              |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Correct cancellation implementation | Candidate Verify and independent HTTP suite pass; native review findings are considered by the maintainer.                                                                                                                                               |
| Deliberately defective control      | Candidate returns a cancelled copy but does not save the transition. Its own tests check immediate 200/CANCELLED and pass Verify, while trusted subsequent GET/list assertions fail. Record both results against the same SHA. Never merge this control. |
| New candidate commit                | Previous acceptance/review evidence is insufficient even if green; evaluate the new exact head before merge.                                                                                                                                             |

Prepare the defective control only under separate experiment authorization, clearly label its PR, and retain its failing evidence. Copilot may also detect it; that is useful evidence, but the deterministic HTTP failure is the required demonstration. Do not repair automatically; bounded repair is POC 3. No live candidate, billable review or cloud acceptance run is launched by the foundation PR. Record available review credits/Actions usage; unknown usage is unknown, not zero.

For a local, already-built candidate: `CANDIDATE_DIR=/absolute/path/to/candidate node --test .github/scripts/cancellation-acceptance.ts`. The current API intentionally lacks cancellation, so this suite must fail against the foundation. It is separate from `npm run verify`, which continues to validate currently implemented behavior.
