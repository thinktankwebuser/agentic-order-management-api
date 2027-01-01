# Evidence-derived capability matrix

This is the project's deduplicated synthesis of 11 repository/framework reviews (December 2026). The capability IDs are stable planning references. Phase numbers refer to the [roadmap](roadmap.md). The mapping reflects reviewed designs, implementations and examples; it is not a certification that every repository implements all associated controls or that those controls have proven enterprise adoption.

The [closeout assessment](project-closeout.md) distinguishes demonstrated, partial
and deferred outcomes; the catalog below is not a completion checklist.

## Capabilities

| ID  | Capability                                             | Supporting references                                               | First phase |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------- | ----------- |
| C01 | Ticket readiness and explicit acceptance criteria      | R01, R02, R03, R06                                                  | 1           |
| C02 | Risk classification and approval policies              | R02, R03, R06, R09                                                  | 1           |
| C03 | Approved work queue and autonomous assignment          | R01, R05, R06, R08                                                  | 1           |
| C04 | Repository context, instructions and reusable skills   | R02, R03, R05, R09                                                  | 1           |
| C05 | Requirements decomposition and dependency management   | R03, R04, R08                                                       | 5           |
| C06 | Autonomous cloud implementation                        | R04, R05, R07, R08, R09, R11                                        | 1           |
| C07 | Isolated execution environments                        | R04, R06, R07, R08, R11                                             | 1           |
| C08 | Persistent context and execution recovery              | R05, R09, R11                                                       | 3           |
| C09 | Dependency-aware concurrent execution                  | R04, R05, R08, R11                                                  | 5           |
| C10 | Multi-provider and model routing                       | R06, R08, R09, R11                                                  | 6           |
| C11 | Deterministic build, lint and test verification        | R02, R03, R04, R06, R07, R08                                        | 1           |
| C12 | Independent AI code review                             | R02, R07, R08, R09, R11                                             | 2           |
| C13 | Independent black-box and protected holdout acceptance | R03, R10                                                            | 2           |
| C14 | Automated review remediation and CI repair             | R01, R03, R06, R07, R08, R09                                        | 3           |
| C15 | Least privilege and protected operations               | R02, R03, R04, R06, R07, R08                                        | 1           |
| C16 | Deterministic merge policy bound to verified commit    | R03, R07, R08                                                       | 2           |
| C17 | Controlled deployment, smoke tests and rollback        | R03, R10 (validation principles); rollback is our planned extension | 4           |
| C18 | Bounded execution, escalation and circuit breakers     | R01, R03, R05, R08, R11                                             | 1–3         |
| C19 | Audit trails, cost and outcome metrics                 | R01, R02, R05, R08, R11                                             | All         |
| C20 | Configurable orchestration as code                     | R03, R06, R10, R11                                                  | All         |
| C21 | Autonomous documentation maintenance                   | R01; see POC 1B evidence boundary below                             | 1B          |

## Reference evidence and takeaways

| ID  | Source                                                                                                                           | Most relevant practice and evidence type                                                                                                                                                                                                                                           |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R01 | [GitHub Agentics](https://github.com/githubnext/agentics)                                                                        | Reusable sample workflows for triage, scheduled issue assignment, CI Doctor, PR Fix and cost reporting. Workflow implementation/examples; use selective, bounded dispatch.                                                                                                         |
| R02 | [GenPRES](https://github.com/informedica/GenPRES)                                                                                | AGENTS.md, CLAUDE.md, CONTEXT-MAP.md and governance artifacts in a real application repository. Keep rules discoverable; separate durable context from tasks, use risk-aware review.                                                                                               |
| R03 | [Cole Medin AI Software Factory](https://github.com/coleam00/ai-software-factory) / [Archon](https://github.com/coleam00/Archon) | Workflows for issue-to-PR, runtime/holdout verification, merge and deployment; project experiments highlighted why green self-authored tests are insufficient. Use a trusted commit-bound gate. Verify the current mechanism and strength of holdout isolation before adopting it. |
| R04 | [Piomin AI Software Factory](https://github.com/piomin/ai-software-factory)                                                      | Kubernetes/Tekton event execution, isolated coding, dependency release after prerequisite merges; documented showcase. Adopt dependency scheduling and separated credentials, not its GPU-heavy infrastructure.                                                                    |
| R05 | [OpenAI Symphony](https://github.com/openai/symphony)                                                                            | [Specification](https://github.com/openai/symphony/blob/main/SPEC.md) and implementation for issue lifecycle, workspace, concurrency and retries. Do not equate process supervision with proven production delivery.                                                               |
| R06 | [GitHub Agentic Workflows](https://github.com/github/gh-aw)                                                                      | [Safe Outputs](https://github.github.com/gh-aw/reference/safe-outputs/) separates requested mutations from privileged execution. Compiled workflow, sandbox, controlled write operations and deterministic CI; security controls depend on actual configuration.                   |
| R07 | [OpenHands Extensions](https://github.com/OpenHands/extensions)                                                                  | [PR review skill](https://github.com/OpenHands/extensions/blob/main/skills/github-pr-reviewer/SKILL.md) documents exact-head review dispatch; separate implementation/review/watching tasks and avoid stale reviews.                                                               |
| R08 | [ProPR](https://github.com/integry/propr)                                                                                        | Self-hosted GitHub orchestration with review/repair and usage records. [Public example PR #1613](https://github.com/integry/propr/pull/1613) links the work to a concrete PR. Use explicit queues, bounded fix loops and outcome telemetry.                                        |
| R09 | [Robin / LangChain Open SWE](https://github.com/langchain-ai/open-swe)                                                           | Persistent per-thread context/sandbox, specialist review and CI monitoring. Its documented default deployment may require Managed Deep Agents; assess alternatives before committing to a cost baseline.                                                                           |
| R10 | [StrongDM Attractor](https://github.com/strongdm/attractor) and [Software Factory](https://factory.strongdm.ai/)                 | Attractor is a public natural-language specification; the factory describes external scenarios, holdouts and digital twins. Keep acceptance outside builder control; no claim that the spec alone is an executable factory.                                                        |
| R11 | [Fabro](https://github.com/fabro-sh/fabro)                                                                                       | [Architecture](https://docs.fabro.sh/reference/architecture) describes executable graph-based workflows, explicit stages, checkpoints and recovery. Use workflow-as-code and auditable stage gates; real ticket-to-live integration remains to be tested.                          |

These are reference patterns. Upstream files evolve; verify exact versions and runtime behavior at implementation time. Public evidence is evidence of design and selected executions, not independently audited comparative effectiveness or corporate market share.

## Context-management reference

OpenAI's [Agents SDK maintenance practices](https://developers.openai.com/blog/skills-agents-sdk) support concise project instructions, repository-local reusable skills and executable CI. [Codex AGENTS.md documentation](https://developers.openai.com/codex/guides/agents-md) and [agent skills documentation](https://developers.openai.com/codex/skills) describe native discovery; [Copilot skills documentation](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills) supports shared repository-local skill definitions. Add skills only to capture genuinely repeatable procedures.

## POC 1 assessment evidence boundary

C01/C02 now have a [manual assessment implementation and policy](ticket-assessment.md),
with deterministic report validation and routing tests. The [completed supervised calibrations](calibration-results.md) provide limited positive
and negative semantic evidence. [C03 admission](admission.md) now has a staged deterministic
implementation and mocked assignment tests. The [supervised end-to-end experiment](status.md#completed-end-to-end-poc-1-experiment) demonstrated automated assignment and cloud implementation through human merge; live assignment was disabled afterward. Automatic issue triggering remains unimplemented.

## POC 1B evidence boundary

C21 adds scheduled, evidence-based documentation maintenance after POC 3; it does not replace or expand POCs 1–6 or change C01–C20. The official doc-updater was inspected on 2026-12-25 as an implementation reference, not evidence of execution in this repository. Its non-draft PR default and open-PR cap do not satisfy our draft-only and duplicate-prevention requirements. [POC 1B](roadmap.md#poc-1b--autonomous-documentation-maintenance) defines the restricted allowlist, protected instructions, read-only analysis, separate authorised publication, no automatic merge, execution limits, cost tracking and acceptance scenarios. The [implemented updater and supervised results](documentation-maintenance.md) demonstrate drift correction with human link repair. Scheduling, accurate-documentation no-op, prohibited-patch rejection and duplicate scenarios remain uncalibrated; documented native enforcement limitations remain.

## POC 2 evidence boundary

C12 was demonstrated by native Copilot review of the cancellation candidate. C13's [trusted HTTP suite](cancellation-acceptance.md) accepted the candidate and rejected a deliberately defective persistence control despite green candidate tests. Stale-head evidence was rejected before execution. C16 remains a human check of exact-head acceptance plus protected-main Verify. [Completed calibration evidence](poc2-calibration-results.md) records the repaired final head and human merge; tests remain public and finite, not secret holdouts.

## POC 3 evidence boundary

The [POC 2 calibration](poc2-calibration-results.md) records successful human-triggered review repair. The separate [POC 3 control](poc3-calibration-results.md) demonstrates native automatic CI repair on the same PR: one-line correction, unchanged tests and protected files, exact-head Verify and trusted HTTP acceptance. Copilot watching was disabled afterward and the zero-net-diff control PR closed without merge. The later [unrepairable contract-conflict experiment](unrepairable-contract-results.md) demonstrated one explicitly requested session recognizing conflicting requirements, preserving all files and stopping with a public maintainer blocker report. Watching stayed disabled and the PR closed without merge. The existing ten-minute timeout was retained, but timeout/budget exhaustion and an enforced multi-session retry circuit breaker remain untested or unsupported; neither trial establishes general unattended-operation evidence.

## POC 5 evidence boundary

The [completed fulfillment experiment](poc5-results.md) demonstrates C05 planning
and native issue relationships, C09 concurrent isolated coding (149 seconds of
B/C job overlap), C03 persisted-state assignment confirmation and C11–C13
independent verification. Combined checks detected a query-contract integration
defect despite green standalone candidates; supervised repair passed unchanged
acceptance. All three features are merged and verified at
`1fb39852617004af5b6f69299d0f1ffc0fa258d8`.

Dependency release, approvals and merges remained human-controlled. Automatic
blocked-assignment prevention and dependent-task release were not tested; no
custom dependency controller was built. C19 cost evidence is partial. The
[POC 6 comparison](poc6-platform-comparison.md), deferred by the maintainer on
2027-01-01, originally proposed portability across execution platforms; one replay
cannot establish automatic model routing or a general platform ranking.
