import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
// Native Node execution consumes TypeScript directly; tsc supplies the module type.
const { assess, issueNumber } = (await import(
  new URL('./record-assessment.ts', import.meta.url).href
)) as typeof import('./record-assessment.js');

export const repository = 'thinktankwebuser/agentic-order-management-api';
// Activation requires a separately authorized, reviewed code change. No variable
// or workflow input can enable writes in this increment.
export const LIVE_ASSIGNMENT = false;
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
  requireThat(
    !e.timeline.some((t) =>
      ['assigned', 'cross-referenced', 'connected'].includes(String(t.event)),
    ),
    'Previous execution or linked work requires human review',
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
  const assigned = object(
    await api(`${path}/assignees`, 'POST', {
      assignees: ['copilot-swe-agent[bot]'],
      agent_assignment: {
        target_repo: repository,
        base_branch: 'main',
        custom_instructions:
          'Implement only the authorized issue contract. Follow AGENTS.md and run npm run verify. Never merge.',
        custom_agent: '',
        model: '',
      },
    }),
  );
  requireThat(
    Array.isArray(assigned.assignees) &&
      assigned.assignees.some(
        (a) => object(a).login === 'copilot-swe-agent[bot]',
      ),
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
  const timeline = await api(
    `${prefix}/issues/${number}/timeline?per_page=100`,
  );
  requireThat(
    Array.isArray(timeline) && timeline.length < 100,
    'Incomplete timeline; manual review required',
  );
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
    timeline: timeline.map(object),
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
      : 'Eligible for staged admission. Live assignment disabled; no repository writes.',
  );
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
