import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const requirementKeys = [
  'problem',
  'scope',
  'acceptanceCriteria',
  'verification',
];
const highRisk = [
  'security',
  'governance',
  'dependencies',
  'infrastructure',
  'scopeUncertain',
  'untrustedInstructions',
];
const mediumRisk = ['apiContract', 'dataLifecycle'];

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Expected an object');
  }
  return value as Record<string, unknown>;
}

function exactKeys(value: Record<string, unknown>, keys: string[]): void {
  const actual = Object.keys(value);
  if (
    actual.length !== keys.length ||
    actual.some((key) => !keys.includes(key))
  ) {
    throw new Error('Unexpected or missing assessment fields');
  }
}

function text(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 1500) {
    throw new Error('Expected bounded, nonempty evidence text');
  }
  return value;
}

function list(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 20) {
    throw new Error('Expected a bounded list');
  }
  return value.map(text);
}

export function issueNumber(value: string): number {
  if (!/^[1-9][0-9]{0,9}$/.test(value)) {
    throw new Error('Issue number must be a positive decimal integer');
  }
  return Number(value);
}

/** Model findings are untrusted; only this policy derives risk and routing. */
export function assess(value: unknown, updatedAt: string, state: string) {
  const input = record(value);
  exactKeys(input, [
    'issueUpdatedAt',
    'summary',
    'requirements',
    'riskSignals',
    'affectedPaths',
    'ambiguities',
    'questions',
  ]);
  if (input.issueUpdatedAt !== updatedAt) {
    throw new Error(
      'Issue changed or observation is missing; reassessment required',
    );
  }
  const requirements = record(input.requirements);
  exactKeys(requirements, requirementKeys);
  let complete = true;
  for (const key of requirementKeys) {
    const finding = record(requirements[key]);
    exactKeys(finding, ['status', 'evidence']);
    if (
      typeof finding.status !== 'string' ||
      !['present', 'missing', 'ambiguous'].includes(finding.status)
    ) {
      throw new Error('Invalid requirement status');
    }
    text(finding.evidence);
    complete &&= finding.status === 'present';
  }
  const signals = record(input.riskSignals);
  exactKeys(signals, [...highRisk, ...mediumRisk]);
  for (const key of [...highRisk, ...mediumRisk]) {
    const finding = record(signals[key]);
    exactKeys(finding, ['status', 'evidence']);
    if (
      typeof finding.status !== 'string' ||
      !['yes', 'no', 'unknown'].includes(finding.status)
    ) {
      throw new Error('Invalid risk signal');
    }
    text(finding.evidence);
  }
  const affectedPaths = list(input.affectedPaths);
  const ambiguities = list(input.ambiguities);
  const questions = list(input.questions);
  const protectedScope =
    affectedPaths.length === 0 ||
    affectedPaths.some(
      (path) =>
        !/^(src\/[\w/-]+\.ts|tests\/[\w/-]+\.test\.ts|README\.md|docs\/architecture\.md)$/.test(
          path,
        ) || path.includes('..'),
    );
  const isHigh =
    protectedScope ||
    [...highRisk, ...mediumRisk].some(
      (key) => record(signals[key]).status === 'unknown',
    ) ||
    highRisk.some((key) => record(signals[key]).status === 'yes');
  const risk = isHigh
    ? 'high'
    : mediumRisk.some((key) => record(signals[key]).status === 'yes')
      ? 'medium'
      : 'low';
  const incomplete =
    !complete || ambiguities.length > 0 || questions.length > 0;
  return {
    ...input,
    summary: text(input.summary),
    risk,
    recommendation:
      risk === 'high' || state !== 'open'
        ? 'escalate'
        : incomplete
          ? 'require-clarification'
          : 'proceed',
    workAuthorized: false,
    policyVersion: 1,
    protectedScope,
  };
}

export function extractAssessment(value: unknown): unknown {
  const output = record(value);
  if (!Array.isArray(output.items))
    throw new Error('Missing assessment output');
  const reports = output.items
    .map(record)
    .filter((i) => i.type === 'record_assessment');
  if (reports.length !== 1 || typeof reports[0]?.assessment !== 'string') {
    throw new Error('Exactly one assessment is required');
  }
  if (output.items.some((i) => record(i).type !== 'record_assessment')) {
    throw new Error('Incomplete or unexpected output; no assessment accepted');
  }
  const report = reports[0].assessment;
  if (Buffer.byteLength(report) > 10240)
    throw new Error('Assessment too large');
  return JSON.parse(report) as unknown;
}

async function main(): Promise<void> {
  const number = issueNumber(process.env.ISSUE_NUMBER ?? '');
  const repository = process.env.GITHUB_REPOSITORY;
  const sha = process.env.GITHUB_SHA;
  if (
    repository !== 'thinktankwebuser/agentic-order-management-api' ||
    !sha ||
    !/^[a-f0-9]{40}$/.test(sha)
  ) {
    throw new Error('Invalid trusted run context');
  }
  const raw = readFileSync(process.env.GH_AW_AGENT_OUTPUT ?? '', 'utf8');
  if (Buffer.byteLength(raw) > 65536)
    throw new Error('Output envelope too large');
  const response = await fetch(
    `https://api.github.com/repos/${repository}/issues/${number}`,
    {
      headers: {
        Authorization: `Bearer ${process.env.GH_TOKEN ?? ''}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      signal: AbortSignal.timeout(15000),
      redirect: 'error',
    },
  );
  if (!response.ok)
    throw new Error(`Issue read failed: HTTP ${response.status}`);
  const issue = record((await response.json()) as unknown);
  if (issue.pull_request || issue.number !== number) {
    throw new Error('Requested object must be an issue, not a pull request');
  }
  const assessment = assess(
    extractAssessment(JSON.parse(raw) as unknown),
    text(issue.updated_at),
    text(issue.state),
  );
  // Preserve the assessed body by digest, without copying untrusted/raw secrets
  // into a new report. The source URL and timestamp allow audit and re-evaluation.
  const result = {
    schemaVersion: 1,
    repository,
    issueNumber: number,
    issueUrl: `https://github.com/${repository}/issues/${number}`,
    issueState: issue.state,
    issueUpdatedAt: issue.updated_at,
    issueContentSha256: createHash('sha256')
      .update(JSON.stringify({ title: issue.title, body: issue.body }))
      .digest('hex'),
    sourceSha: sha,
    runUrl: `https://github.com/${repository}/actions/runs/${process.env.GITHUB_RUN_ID}`,
    runAttempt: process.env.GITHUB_RUN_ATTEMPT,
    assessedAt: new Date().toISOString(),
    usageAndCost: 'unknown; inspect gh-aw usage artifacts',
    assessment,
  };
  writeFileSync('/tmp/ticket-assessment.json', JSON.stringify(result, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) {
    // Never render model prose as Markdown/HTML or workflow commands.
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `Ticket #${number}: ${assessment.risk} risk; ${assessment.recommendation}. ` +
        'Advisory only; no work authorized. Download ticket-assessment for evidence.\n',
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
