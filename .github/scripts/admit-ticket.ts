import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { setTimeout } from 'node:timers/promises';
// Native Node execution consumes TypeScript directly; tsc supplies the module type.
const { assess, issueNumber } = (await import(
  new URL('./record-assessment.ts', import.meta.url).href
)) as typeof import('./record-assessment.js');

export const repository = 'thinktankwebuser/agentic-order-management-api';
// Only the opt-in, environment-protected assignment job receives activation.
// The read-only admission job never receives this variable or its credential.
export const LIVE_ASSIGNMENT = process.env.LIVE_ASSIGNMENT_ENABLED === 'true';
export const maintainer = 'thinktankwebuser';
type ObjectData = Record<string, unknown>;
export function object(value: unknown): ObjectData {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid evidence object');
  return value as ObjectData;
}
function requireThat(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
export function digest(issue: ObjectData): string {
  requireThat(
    typeof issue.title === 'string' &&
      (typeof issue.body === 'string' || issue.body === null),
    'Invalid issue content',
  );
  return createHash('sha256')
    .update(JSON.stringify({ title: issue.title, body: issue.body }))
    .digest('hex');
}
export interface Evidence {
  authorized: boolean;
  actor: string;
  permission: string;
  ref: string;
  attempt: string;
  issue: ObjectData;
  report: ObjectData;
  run: ObjectData;
  mainSha: string;
  authorizedDigest: string;
  runId: string;
  now: number;
  timeline: ObjectData[];
  informationalReferencesSha256?: string;
}
/** GitHub closing links are implementation evidence. Non-closing mentions are
 * not proof of either implementation or its absence: require human diff review. */
export function referenceReview(
  e: Pick<Evidence, 'timeline' | 'issue' | 'mainSha'>,
) {
  const references = e.timeline
    .map((event) => {
      requireThat(
        event.__typename === 'CrossReferencedEvent',
        'Previous execution or linked work requires human review',
      );
      requireThat(
        typeof event.id === 'string' &&
          event.id.length > 0 &&
          event.isCrossRepository === false &&
          event.willCloseTarget === false,
        'Closing, cross-repository or ambiguous reference',
      );
      const source = object(event.source);
      const author = object(source.author);
      const closing = object(source.closingIssuesReferences);
      requireThat(
        source.__typename === 'PullRequest' &&
          object(source.repository).nameWithOwner === repository &&
          typeof source.id === 'string' &&
          source.id.length > 0 &&
          Number.isSafeInteger(source.number) &&
          Number(source.number) > 0 &&
          source.url ===
            `https://github.com/${repository}/pull/${String(source.number)}` &&
          source.state === 'MERGED' &&
          typeof source.headRefOid === 'string' &&
          /^[a-f0-9]{40}$/.test(source.headRefOid) &&
          typeof source.updatedAt === 'string' &&
          Number.isFinite(Date.parse(source.updatedAt)) &&
          typeof source.title === 'string' &&
          typeof source.body === 'string' &&
          author.__typename === 'User' &&
          typeof author.login === 'string' &&
          author.login.length > 0 &&
          object(closing.pageInfo).hasNextPage === false &&
          Array.isArray(closing.nodes),
        'Unresolved, agent-authored or incomplete reference requires human review',
      );
      const targets = closing.nodes.map((node) => {
        const target = object(node);
        const name = object(target.repository).nameWithOwner;
        requireThat(
          typeof name === 'string' &&
            Number.isSafeInteger(target.number) &&
            Number(target.number) > 0,
          'Incomplete closing-link evidence',
        );
        requireThat(
          name !== repository || target.number !== e.issue.number,
          'Linked implementation PR requires human review',
        );
        return { repository: name, number: target.number };
      });
      return {
        eventId: event.id,
        id: source.id,
        number: source.number,
        url: source.url,
        state: source.state,
        headRefOid: source.headRefOid,
        updatedAt: source.updatedAt,
        author: author.login,
        titleSha256: createHash('sha256').update(source.title).digest('hex'),
        bodySha256: createHash('sha256').update(source.body).digest('hex'),
        closingIssues: targets,
      };
    })
    .sort((a, b) =>
      a.eventId < b.eventId ? -1 : a.eventId > b.eventId ? 1 : 0,
    );
  requireThat(
    new Set(references.map((r) => r.eventId)).size === references.length,
    'Duplicate reference evidence',
  );
  const sha256 =
    references.length === 0
      ? ''
      : createHash('sha256')
          .update(
            JSON.stringify({
              repository,
              issueNumber: e.issue.number,
              issueContentSha256: digest(e.issue),
              sourceSha: e.mainSha,
              references,
            }),
          )
          .digest('hex');
  return { sha256, references };
}

/** Read complete, bounded execution/link history; never infer closure from prose. */
export async function readExecutionHistory(
  api: Api,
  number: number,
): Promise<ObjectData[]> {
  const result = object(
    await api('/graphql', 'POST', {
      query: `query($number: Int!) {
      repository(owner: "thinktankwebuser", name: "agentic-order-management-api") {
        nameWithOwner
        issue(number: $number) {
          number url
          timelineItems(first: 100, itemTypes: [ASSIGNED_EVENT, CONNECTED_EVENT, CROSS_REFERENCED_EVENT]) {
            pageInfo { hasNextPage }
            nodes {
              __typename
              ... on AssignedEvent { id }
              ... on ConnectedEvent { id }
              ... on CrossReferencedEvent {
                id isCrossRepository willCloseTarget
                source {
                  __typename
                  ... on PullRequest {
                    id number url title body updatedAt state headRefOid
                    author { login __typename }
                    repository { nameWithOwner }
                    closingIssuesReferences(first: 100) {
                      pageInfo { hasNextPage }
                      nodes { number repository { nameWithOwner } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }`,
      variables: { number },
    }),
  );
  requireThat(
    result.errors === undefined ||
      (Array.isArray(result.errors) && result.errors.length === 0),
    'Execution history query failed',
  );
  const repo = object(object(result.data).repository);
  const issue = object(repo.issue);
  const timeline = object(issue.timelineItems);
  requireThat(
    repo.nameWithOwner === repository &&
      issue.number === number &&
      issue.url === `https://github.com/${repository}/issues/${number}` &&
      object(timeline.pageInfo).hasNextPage === false &&
      Array.isArray(timeline.nodes),
    'Incomplete or wrong execution history',
  );
  return timeline.nodes.map(object);
}
/** All API evidence is obtained outside the model. Authorization is the explicit
 * authenticated manual dispatch, never an issue label, comment or model claim. */
export function admit(e: Evidence) {
  requireThat(
    e.authorized === true,
    'Explicit revision authorization required',
  );
  requireThat(
    e.actor === maintainer && ['admin', 'maintain'].includes(e.permission),
    'Verified maintainer required',
  );
  requireThat(
    e.ref === 'refs/heads/main' && e.attempt === '1',
    'Main dispatch, first attempt required',
  );
  requireThat(
    /^[a-f0-9]{40}$/.test(e.mainSha) && /^[1-9][0-9]{0,14}$/.test(e.runId),
    'Invalid source identity',
  );
  const i = e.issue,
    r = e.report,
    run = e.run;
  requireThat(
    Number.isSafeInteger(i.number) &&
      Number(i.number) > 0 &&
      !i.pull_request &&
      i.state === 'open' &&
      i.locked === false,
    'Open unlocked issue required',
  );
  requireThat(
    Array.isArray(i.assignees) && i.assignees.length === 0 && i.comments === 0,
    'Existing assignment, reservation or unassessed comments',
  );
  const review = referenceReview(e);
  requireThat(
    (e.informationalReferencesSha256 ?? '') === review.sha256,
    `Explicit informational-reference review required; expected SHA-256: ${review.sha256}`,
  );
  requireThat(
    /^[a-f0-9]{64}$/.test(e.authorizedDigest) &&
      digest(i) === e.authorizedDigest,
    'Authorization revision mismatch',
  );
  requireThat(
    run.id === Number(e.runId) &&
      run.event === 'workflow_dispatch' &&
      run.head_branch === 'main' &&
      run.head_sha === e.mainSha &&
      run.path === '.github/workflows/ticket-assessment.lock.yml' &&
      run.status === 'completed' &&
      run.conclusion === 'success' &&
      run.run_attempt === 1,
    'Untrusted, incomplete, failed, blocked or stale assessment run',
  );
  requireThat(
    object(run.repository).full_name === repository,
    'Wrong run repository',
  );
  requireThat(
    r.schemaVersion === 1 &&
      r.repository === repository &&
      r.issueNumber === i.number &&
      r.issueUrl ===
        `https://github.com/${repository}/issues/${String(i.number)}` &&
      r.issueState === 'open' &&
      r.issueUpdatedAt === i.updated_at &&
      r.issueContentSha256 === e.authorizedDigest &&
      r.sourceSha === e.mainSha &&
      r.runUrl === `https://github.com/${repository}/actions/runs/${e.runId}` &&
      r.runAttempt === '1',
    'Assessment provenance or revision mismatch',
  );
  requireThat(
    typeof r.assessedAt === 'string' &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(r.assessedAt),
    'Invalid assessment timestamp',
  );
  const age = e.now - Date.parse(r.assessedAt);
  requireThat(
    Number.isFinite(age) && age >= 0 && age <= 24 * 60 * 60 * 1000,
    'Assessment expired or future dated',
  );
  const original = object(r.assessment);
  const findings = { ...original };
  for (const key of [
    'risk',
    'recommendation',
    'workAuthorized',
    'policyVersion',
    'protectedScope',
  ])
    delete findings[key];
  const computed = assess(findings, String(i.updated_at), 'open');
  requireThat(
    isDeepStrictEqual(original, computed),
    'Invalid or forged policy output',
  );
  requireThat(
    computed.recommendation === 'proceed' &&
      computed.risk !== 'high' &&
      !computed.protectedScope,
    'Assessment ineligible',
  );
  return {
    schemaVersion: 1,
    issueNumber: i.number,
    issueContentSha256: e.authorizedDigest,
    issueUpdatedAt: i.updated_at,
    assessmentRunId: e.runId,
    sourceSha: e.mainSha,
    authorizedBy: e.actor,
    eligible: true,
    liveAssignmentEnabled: LIVE_ASSIGNMENT,
    informationalReferenceReview: review,
  };
}

export type Api = (
  path: string,
  method?: string,
  body?: unknown,
) => Promise<unknown>;
/** One durable reservation before one non-retried assignment. Ambiguous failures
 * retain the reservation; manual reconciliation is required, never auto retry. */
export async function assignOnce(
  api: Api,
  e: Evidence,
  enabled: boolean,
): Promise<void> {
  requireThat(enabled, 'Live assignment disabled');
  admit(e);
  const user = object(await api('/user'));
  requireThat(
    user.login === maintainer &&
      user.type === 'User' &&
      Number.isSafeInteger(user.id) &&
      Number(user.id) > 0,
    'Dispatcher must use maintainer user credential',
  );
  // GitHub documents suggestedActors, not the REST assignee probe, for Copilot.
  const result = object(
    await api('/graphql', 'POST', {
      query: `query {
      repository(owner: "thinktankwebuser", name: "agentic-order-management-api") {
        nameWithOwner
        suggestedActors(capabilities: [CAN_BE_ASSIGNED], first: 100) {
          nodes { login __typename ... on Bot { id } }
          pageInfo { hasNextPage }
        }
      }
    }`,
    }),
  );
  requireThat(
    result.errors === undefined ||
      (Array.isArray(result.errors) && result.errors.length === 0),
    'Copilot eligibility query failed',
  );
  const repo = object(object(result.data).repository);
  const actors = object(repo.suggestedActors);
  requireThat(
    repo.nameWithOwner === repository &&
      object(actors.pageInfo).hasNextPage === false &&
      Array.isArray(actors.nodes),
    'Incomplete Copilot eligibility evidence',
  );
  const nodes = actors.nodes.map(object);
  requireThat(
    nodes.every(
      (node) =>
        typeof node.login === 'string' &&
        (node.__typename === 'Bot' || node.__typename === 'User'),
    ),
    'Incomplete Copilot actor identity',
  );
  const copilot = nodes.filter((node) => node.login === 'copilot-swe-agent');
  requireThat(
    copilot.length === 1 &&
      copilot[0]?.__typename === 'Bot' &&
      typeof copilot[0].id === 'string' &&
      copilot[0].id.length > 0,
    'Copilot eligibility check failed',
  );
  const path = `/repos/${repository}/issues/${String(e.issue.number)}`;
  const current = object(await api(path));
  admit({
    ...e,
    issue: current,
    mainSha: String(object(await api(`/repos/${repository}/commits/main`)).sha),
    timeline: await readExecutionHistory(api, Number(e.issue.number)),
  });
  const reservationBody = `POC1 admission reservation: run ${e.runId}; revision ${e.authorizedDigest}. No automatic retry. Authorized by ${e.actor}.`;
  const reservation = object(
    await api(`${path}/comments`, 'POST', {
      body: reservationBody,
    }),
  );
  requireThat(
    Number.isSafeInteger(reservation.id) && Number(reservation.id) > 0,
    'Reservation not confirmed',
  );
  const latest = object(await api(path));
  requireThat(
    digest(latest) === e.authorizedDigest &&
      latest.state === 'open' &&
      latest.locked === false &&
      latest.comments === 1 &&
      Array.isArray(latest.assignees) &&
      latest.assignees.length === 0,
    'Issue changed after reservation',
  );
  const comments = await api(`${path}/comments?per_page=100`);
  requireThat(
    Array.isArray(comments) && comments.length === 1,
    'Missing or replaced reservation',
  );
  const confirmed = object(comments[0]);
  const author = object(confirmed.user);
  requireThat(
    confirmed.id === reservation.id &&
      confirmed.body === reservationBody &&
      author.id === user.id &&
      author.login === maintainer &&
      author.type === 'User',
    'Missing, edited or replaced reservation',
  );
  const isVerifiedBot = (a: unknown): boolean =>
    a !== null &&
    typeof a === 'object' &&
    !Array.isArray(a) &&
    object(a).type === 'Bot' &&
    object(a).node_id === copilot[0]?.id;
  // The POST response is not authoritative: GitHub may persist assignment even
  // when its response is incomplete, malformed, non-2xx or lost in transport.
  // Never repeat this write, including after a timeout.
  try {
    const response = await api(`${path}/assignees`, 'POST', {
      assignees: ['copilot-swe-agent[bot]'],
      agent_assignment: {
        target_repo: repository,
        base_branch: 'main',
        custom_instructions:
          'Implement only the authorized issue contract. Follow AGENTS.md and run npm run verify. Never merge.',
        custom_agent: '',
        model: '',
      },
    });
    const assignees = object(response).assignees;
    console.info('Assignment POST response', {
      assigneesArray: Array.isArray(assignees),
      verifiedBotPresent:
        Array.isArray(assignees) && assignees.some(isVerifiedBot),
    });
  } catch {
    // Do not log exception text: it may contain credentials or response content.
    console.info('Assignment POST response unavailable; reconciling read-only');
  }
  // Three reads, two seconds apart; each production API request has a 15s
  // timeout. No write follows this point, even if all reads fail or are unclear.
  for (let attempt = 1; attempt <= 3; attempt++) {
    if (attempt > 1) await setTimeout(2000);
    try {
      const persisted = object(await api(path));
      const assignees = persisted.assignees;
      const verifiedBotPresent =
        Array.isArray(assignees) && assignees.some(isVerifiedBot);
      const confirmed =
        persisted.number === e.issue.number && verifiedBotPresent;
      console.info('Assignment reconciliation', {
        attempt,
        assigneesArray: Array.isArray(assignees),
        verifiedBotPresent,
        confirmed,
      });
      if (confirmed) return;
    } catch {
      console.info('Assignment reconciliation read unavailable', { attempt });
    }
  }
  throw new Error(
    'Assignment outcome uncertain; reconcile reservation manually',
  );
}

async function main(): Promise<void> {
  requireThat(
    process.env.GITHUB_REPOSITORY === repository &&
      process.env.GITHUB_EVENT_NAME === 'workflow_dispatch',
    'Trusted manual repository context required',
  );
  const event = object(
    JSON.parse(
      readFileSync(process.env.GITHUB_EVENT_PATH ?? '', 'utf8'),
    ) as unknown,
  );
  const inputs = object(event.inputs);
  const number = issueNumber(String(inputs.issue_number));
  const runId = String(inputs.assessment_run_id);
  requireThat(/^[1-9][0-9]{0,14}$/.test(runId), 'Invalid assessment run ID');
  const makeApi =
    (token: string): Api =>
    async (path, method = 'GET', body) => {
      const response = await fetch(`https://api.github.com${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'Content-Type': 'application/json',
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
      if (
        process.env.ADMISSION_MODE === 'assign' &&
        /^\/repos\/thinktankwebuser\/agentic-order-management-api\/issues\/[1-9][0-9]*(\/assignees)?$/.test(
          path,
        )
      ) {
        const requestId = response.headers.get('x-github-request-id');
        console.info('Assignment API response', {
          method,
          status: response.status,
          requestId:
            requestId && /^[A-Za-z0-9:-]{1,128}$/.test(requestId)
              ? requestId
              : null,
        });
      }
      requireThat(
        response.ok,
        `GitHub evidence unavailable: HTTP ${response.status}`,
      );
      return response.status === 204
        ? null
        : ((await response.json()) as unknown);
    };
  const api = makeApi(process.env.GH_TOKEN ?? '');
  requireThat(
    inputs.authorize_revision === true || inputs.authorize_revision === 'true',
    'Explicit revision authorization required',
  );
  const assigning = process.env.ADMISSION_MODE === 'assign';
  requireThat(!assigning || LIVE_ASSIGNMENT, 'Live assignment disabled');
  requireThat(
    !assigning ||
      inputs.live_assignment === true ||
      inputs.live_assignment === 'true',
    'Explicit live assignment request required',
  );
  const actor = String(object(event.sender).login);
  requireThat(
    actor === process.env.GITHUB_ACTOR && actor === maintainer,
    'Unverified authorization actor',
  );
  const prefix = `/repos/${repository}`;
  const run = object(await api(`${prefix}/actions/runs/${runId}`));
  // Validate provenance BEFORE downloading any run-controlled artifact.
  requireThat(
    run.path === '.github/workflows/ticket-assessment.lock.yml' &&
      run.head_branch === 'main' &&
      run.conclusion === 'success' &&
      run.run_attempt === 1 &&
      run.event === 'workflow_dispatch' &&
      object(run.repository).full_name === repository,
    'Untrusted assessment artifact source',
  );
  const artifacts = object(
    await api(`${prefix}/actions/runs/${runId}/artifacts?per_page=100`),
  );
  requireThat(
    artifacts.total_count === (artifacts.artifacts as unknown[])?.length,
    'Incomplete artifact inventory',
  );
  const matching = (artifacts.artifacts as unknown[])
    .map(object)
    .filter((a) => a.name === 'ticket-assessment');
  requireThat(
    matching.length === 1 &&
      matching[0]?.expired === false &&
      Number(matching[0].size_in_bytes) < 65536,
    'Missing, expired or oversized assessment',
  );
  const directory = mkdtempSync(join(tmpdir(), 'admission-'));
  execFileSync(
    'gh',
    [
      'run',
      'download',
      runId,
      '--repo',
      repository,
      '--name',
      'ticket-assessment',
      '--dir',
      directory,
    ],
    { stdio: 'pipe' },
  );
  const raw = readFileSync(join(directory, 'ticket-assessment.json'), 'utf8');
  requireThat(Buffer.byteLength(raw) <= 65536, 'Oversized assessment report');
  const issue = object(await api(`${prefix}/issues/${number}`));
  const timeline = await readExecutionHistory(api, number);
  const permission = object(
    await api(`${prefix}/collaborators/${actor}/permission`),
  );
  const mainCommit = object(await api(`${prefix}/commits/main`));
  const evidence: Evidence = {
    authorized:
      inputs.authorize_revision === true ||
      inputs.authorize_revision === 'true',
    actor,
    permission: String(permission.permission),
    ref: process.env.GITHUB_REF ?? '',
    attempt: process.env.GITHUB_RUN_ATTEMPT ?? '',
    issue,
    report: object(JSON.parse(raw) as unknown),
    run,
    mainSha: String(mainCommit.sha),
    authorizedDigest: String(inputs.issue_content_sha256),
    runId,
    now: Date.now(),
    timeline,
    informationalReferencesSha256:
      typeof inputs.informational_references_sha256 === 'string'
        ? inputs.informational_references_sha256
        : '',
  };
  requireThat(
    process.env.GITHUB_SHA === mainCommit.sha,
    'Admission workflow revision is stale',
  );
  const decision = admit(evidence);
  if (assigning) {
    requireThat(
      Boolean(process.env.COPILOT_ASSIGNMENT_TOKEN),
      'Separate assignment credential required',
    );
    await assignOnce(
      makeApi(process.env.COPILOT_ASSIGNMENT_TOKEN ?? ''),
      evidence,
      LIVE_ASSIGNMENT,
    );
  }
  writeFileSync(
    join(process.env.RUNNER_TEMP ?? tmpdir(), 'admission.json'),
    JSON.stringify(
      {
        ...decision,
        outcome: assigning ? 'assigned' : 'dry-run-only',
        workAuthorized: assigning,
      },
      null,
      2,
    ),
  );
  // The read-only job never receives an assignment token.
  console.log(
    assigning
      ? 'Assignment confirmed; reservation retained.'
      : 'Eligible for staged admission. Read-only decision; no repository writes.',
  );
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
