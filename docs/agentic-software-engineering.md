# Agentic Software Engineering with GitHub

**From business requirements to verified, running software — with human oversight.**

## 1. Beyond AI-assisted coding

An AI coding assistant helps an engineer write code. An agentic engineering system can take responsibility for a much larger task: understanding a requirement, implementing it, producing a pull request, responding to verification failures and returning a result for review.

This project demonstrates how **GitHub can serve as the engineering environment for that work**, bringing together Copilot, Agentic Workflows, Actions, Issues and pull requests.

Using a small Order Management API, we progressed from a real defect fix to business feature delivery, independent quality checks, concurrent implementation and deployment with automated recovery. The coding agents ran in the cloud, independently of the engineer's workstation.

The opportunity is to delegate routine execution while retaining engineering accountability. An engineer can focus on specifying outcomes, evaluating evidence, resolving trade-offs and authorizing consequential changes instead of personally carrying out every implementation step.

This is a working, supervised reference implementation, not a claim of fully unattended engineering or measured productivity improvement.

## 2. How agentic software delivery works

```mermaid
flowchart TD
    A["Business requirement"] --> B["AI assessment and task planning"]
    B -->|Eligible recommendation| C{"Human authorization"}
    C -->|Approved| D["Copilot implements in the cloud and creates a PR"]
    B -->|Unclear or high risk| X["Stop for maintainer decision"]
    D --> W["Human workflow approval when required"]
    W --> E["CI, independent review and acceptance"]
    E -->|Defect found| R{"How is repair initiated?"}
    R -->|Failed CI with Watch and fix enabled| F["Copilot diagnoses and attempts repair"]
    R -->|Maintainer requests repair| F
    R -->|Decision needed| X
    F -->|New revision| W
    F -->|Blocked| X
    E -->|Verified| G["Human review and merge"]
    G -->|Manual deployment dispatch| P["Build and publish approved image"]
    P --> H["Human deployment approval"]
    H --> I["Deploy exact image"]
    I --> J{"Live smoke tests"}
    J -->|Pass| K["Verified running application"]
    J -->|Fail| L["Rollback and verify recovery"]
    N["Merged repository snapshot"] -->|Manual audit dispatch| M["Documentation audit and draft PR if drift is found"]
    M -->|Draft PR| O["Human review and merge"]
```

The diagram brings together separate supervised experiments. A maintainer started ticket assessment and independent acceptance, authorized implementation and chose when to enable automatic CI repair or request a specific repair. Every changed PR revision required fresh verification before merge.

### What makes the system work

Agents need the same foundations that help human engineers deliver reliably:

- **Clear contracts:** issues state the intended outcome, permitted scope and observable acceptance criteria.
- **Discoverable context:** repository instructions, architecture and governance explain how changes should be made.
- **Reproducible execution:** a defined runtime, locked dependencies and one verification command work across local and cloud environments.
- **Independent evidence:** acceptance checks, repository history and workflow results establish whether work is correct.

The AI operates within this engineering environment rather than inventing its own standards.

## 3. From business requirements to working code

Consider a product owner asking for improved order fulfillment: operators should be able to ship orders, filter them by status and see a summary of outstanding work.

### Understand and organize the work

An AI-assisted ticket assessment evaluates completeness, ambiguity and risk. It can recommend proceeding, request clarification or escalate sensitive changes. Its recommendation does not authorize implementation.

We used GitHub Copilot planning to break the fulfillment requirement into three scoped tickets: shipping, status filtering and status summary. GitHub's native issue relationships represented the dependencies.

Shipping was implemented, verified and merged first. The maintainer released filtering and summary only after that prerequisite was complete.

### Delegate implementation

Once authorized, Copilot cloud agent works in an isolated cloud session, reads the repository context, changes the application, adds regression tests and creates a pull request.

Filtering and summary then ran in separate sessions with **149 seconds of actual execution overlap**. This demonstrated that independent tasks can progress concurrently without tying up a developer's workstation. The dependency release itself was human-controlled, not an automatically enforced scheduler.

The result is a reviewable change with a defined scope and recorded verification, rather than an unstructured code suggestion.

[See the fulfillment and concurrency experiment](poc/poc5-results.md) and [ticket assessment evidence](poc/calibration-results.md).

## 4. Establishing confidence in AI-generated software

The most important capability is not code generation. It is the ability to determine whether the generated software actually meets its requirements.

We combined three complementary checks:

| Verification layer         | Role                                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Deterministic CI**       | Linting, formatting, strict type checking, regression tests and production build through GitHub Actions.      |
| **Independent AI review**  | Native Copilot code review examines the proposed change for problems that ordinary automated checks may miss. |
| **Independent acceptance** | Maintainer-controlled HTTP checks exercise the behavior users can observe on the exact PR revision.           |

The cancellation workflow took its acceptance tests from the trusted `main` branch, confirmed that the requested revision was still the latest commit on the PR, and ran those tests against that revision. The candidate could change the application and its own tests while the acceptance criteria stayed fixed.

A deliberately defective cancellation candidate passed all **223 candidate-owned tests** while failing independent acceptance: cancellation returned a successful response but subsequent reads still showed the order as pending. This is a concrete demonstration of why green tests alone are not conclusive.

The converse was also useful. Native code review found a genuine request-body validation defect that the initial independent HTTP suite did not cover. A targeted repair was validated before human merge.

Integration introduced another risk. The filtering and summary candidates both passed their standalone checks, yet their combination allowed a forbidden query parameter on the summary endpoint. Combined acceptance detected the defect before the second merge, and Copilot repaired it.

### Repair what is fixable; escalate what is not

In one controlled experiment, the maintainer enabled Copilot Watch and fix on a PR. Copilot detected a CI failure and restored correct UUID handling in **2 minutes 29 seconds** of job execution, preserving the original tests. Fresh CI and independent acceptance confirmed recovery.

In a separate experiment, a deliberately contradictory requirement asked the system to ship a cancelled order. The maintainer requested one repair session with continuous watching disabled. Copilot identified the conflict, requested a maintainer decision and stopped after **2 minutes 35 seconds**, without changing any files or masking the failed check.

These examples illustrate two appropriate responses: repair an implementation defect, or return an unresolved decision to a human.

[Independent verification results](poc/poc2-calibration-results.md) · [Automatic repair](poc/poc3-calibration-results.md) · [Safe escalation](poc/unrepairable-contract-results.md).

## 5. Deliver and maintain running software

A merged pull request is not the end of the delivery process. The running application must also behave correctly.

Our non-production GitHub Actions deployment built a container for the approved source revision, published it to GitHub Container Registry and deployed it to a private server using Kamal. Human environment approval preceded deployment.

Independent HTTP smoke tests verified the actual running release. We then deployed a deliberately defective cancellation release: the application started and passed its health check, but failed the business-behavior check. The workflow automatically rolled back once to the last verified image and confirmed recovery. The recorded interval from rollback initiation to successful recovery smoke was approximately **11 seconds**; the failed candidate remained visible as a failed workflow.

The deployment trial used an earlier verified release of the API; the later fulfillment features were merged and verified, not deployed as part of this experiment.

Documentation is another opportunity for delegated work. A manually triggered Agentic Workflow audited repository documentation and produced a restricted draft pull request for genuine drift. Human review corrected a broken link before merge.

Together, these experiments extend agentic engineering beyond code generation into release verification, recovery and maintenance.

[Deployment and rollback evidence](poc/deployment.md) · [Documentation maintenance evidence](poc/documentation-maintenance.md).

## 6. Governance and architecture

The design principle is simple: **AI can recommend and execute authorized work; deterministic controls verify outcomes; people retain authority over consequential decisions.**

| Capability                                                                           | Platform or implementation                                                                 |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Planning, cloud coding, PR creation, AI review and repair                            | GitHub Copilot                                                                             |
| Issues, dependency relationships, CI, artifacts, environments and protected branches | GitHub Issues and Actions                                                                  |
| Advisory assessment and bounded documentation proposals                              | GitHub Agentic Workflows with repository-specific policies and controlled outputs          |
| Revision-bound authorization, assignment reconciliation and independent acceptance   | Repository-specific deterministic controls                                                 |
| Image publication, deployment, smoke checks and rollback                             | Actions, GitHub Container Registry, Docker, Kamal and repository-specific deployment logic |

Our custom assignment controls kept AI recommendations separate from authorization, tied approval to the reviewed ticket revision and isolated assignment credentials. When GitHub's immediate response was inconclusive, the workflow checked the saved assignment instead of trying again. These controls also took maintenance: ambiguous references initially blocked legitimate work, ticket edits required renewed approval, and uncertain assignments needed human reconciliation. That experience shaped our adoption advice: start with native capabilities and add custom controls where the risk justifies the upkeep.

Human approval of agent-triggered workflows, independent acceptance decisions and merges remained explicit. AI review informed the decision; it did not approve or merge PRs on behalf of the maintainer. Protected environments also restricted consequential assignment and deployment operations.

These are architectural choices for accountable delegation. They are not claims that GitHub supplies every control natively or that this single-maintainer project establishes enterprise separation of duties.

[Admission design](poc/admission.md) · [Architecture](architecture.md) · [Governance](governance.md).

## 7. What this means for enterprise engineering

This project demonstrates a practical operating model: engineers define outcomes and constraints, cloud agents perform implementation and selected maintenance work, automated checks supply evidence, and humans decide when a change is fit to release.

The potential value is broader than writing code faster. Independent validation catches defects outside an agent's own tests. Parallel execution lets separate work progress together. Automated repair and rollback can reduce the need for hands-on recovery. Escalation preserves human judgment when a problem cannot safely be solved.

### Where to start

1. Use native Copilot cloud agent on well-scoped tickets in a repository with reproducible CI.
2. Preserve human review and merge authority; add independently controlled acceptance for consequential behavior.
3. Introduce repair, parallel execution and controlled deployment as actual engineering needs arise.
4. Add custom authorization and orchestration only when their governance requirements justify the maintenance cost.

Measure successful changes, escaped defects, lead time, human interventions and complete cost against comparable alternatives from the beginning.

The experiments do not establish net productivity savings, total cost savings, unrestricted workload reliability, fully automated dependencies or merge, or a multi-provider orchestration platform. The deployed API used disposable in-memory data; rollback restored software behavior, not data. Independent acceptance was finite and human-gated, not a hostile-code containment guarantee.

**The key takeaway is that useful agentic delivery is achievable with existing GitHub capabilities and disciplined software engineering. The differentiator is not maximum autonomy, but trustworthy delegation.**

For the complete evidence, trade-offs and remaining boundaries, see the [project closeout assessment](poc/project-closeout.md).
