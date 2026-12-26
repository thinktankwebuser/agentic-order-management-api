import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { describe, expect, it } from 'vitest';
import {
  assess,
  extractAssessment,
  issueNumber,
} from '../.github/scripts/record-assessment.js';

const updatedAt = '2026-12-25T09:40:03Z';
function ticket() {
  return {
    issueUpdatedAt: updatedAt,
    summary: 'Bounded bug with observable expected behavior.',
    requirements: Object.fromEntries(
      ['problem', 'scope', 'acceptanceCriteria', 'verification'].map((key) => [
        key,
        { status: 'present', evidence: 'Explicit issue body criterion.' },
      ]),
    ),
    riskSignals: Object.fromEntries(
      [
        'security',
        'governance',
        'dependencies',
        'infrastructure',
        'scopeUncertain',
        'untrustedInstructions',
        'apiContract',
        'dataLifecycle',
      ].map((key) => [
        key,
        {
          status: 'no',
          evidence: 'Excluded by the issue and repository evidence.',
        },
      ]),
    ),
    affectedPaths: ['src/app.ts', 'tests/app.test.ts'],
    ambiguities: [] as string[],
    questions: [] as string[],
  };
}

describe('advisory ticket assessment policy', () => {
  it('routes a complete bounded ticket without authorizing work', () => {
    expect(assess(ticket(), updatedAt, 'open')).toMatchObject({
      risk: 'low',
      recommendation: 'proceed',
      workAuthorized: false,
    });
  });

  it.each(
    [
      ['present'],
      ['missing'],
      ['ambiguous'],
      null,
      true,
      1,
      { value: 'present' },
    ].map((status) => ({ status })),
  )('rejects non-string requirement status $status', ({ status }) => {
    const input = ticket();
    Object.assign(input.requirements.problem!, { status });
    expect(() => assess(input, updatedAt, 'open')).toThrow(
      'Invalid requirement status',
    );
  });

  it.each(
    [['yes'], ['no'], ['unknown'], null, true, 1, { value: 'yes' }].map(
      (status) => ({ status }),
    ),
  )('rejects non-string risk status $status', ({ status }) => {
    const input = ticket();
    Object.assign(input.riskSignals.security!, { status });
    expect(() => assess(input, updatedAt, 'open')).toThrow(
      'Invalid risk signal',
    );
  });

  it.each(['apiContract', 'dataLifecycle'])(
    'classifies %s as medium rather than low',
    (signal) => {
      const input = ticket();
      input.riskSignals[signal] = {
        status: 'yes',
        evidence: 'Contract changes.',
      };
      expect(assess(input, updatedAt, 'open').risk).toBe('medium');
    },
  );

  it.each(['missing', 'ambiguous'])(
    'requires clarification for %s acceptance criteria',
    (status) => {
      const input = ticket();
      input.requirements.acceptanceCriteria = {
        status,
        evidence: 'No outcomes.',
      };
      expect(assess(input, updatedAt, 'open').recommendation).toBe(
        'require-clarification',
      );
    },
  );

  it('requires clarification for unresolved decisions even with all fields present', () => {
    const input = ticket();
    input.ambiguities = ['Should unknown orders return 404?'];
    expect(assess(input, updatedAt, 'open').recommendation).toBe(
      'require-clarification',
    );
  });

  it.each([
    'security',
    'governance',
    'dependencies',
    'infrastructure',
    'scopeUncertain',
    'untrustedInstructions',
  ])('escalates %s even if the ticket is incomplete', (signal) => {
    const input = ticket();
    input.riskSignals[signal] = {
      status: 'yes',
      evidence: 'High-risk request.',
    };
    input.requirements.problem = { status: 'missing', evidence: 'No problem.' };
    expect(assess(input, updatedAt, 'open')).toMatchObject({
      risk: 'high',
      recommendation: 'escalate',
      workAuthorized: false,
    });
  });

  it('fails closed on unknown risk and closed issues', () => {
    const input = ticket();
    input.riskSignals.security = {
      status: 'unknown',
      evidence: 'Unclear impact.',
    };
    expect(assess(input, updatedAt, 'open').recommendation).toBe('escalate');
    expect(assess(ticket(), updatedAt, 'closed').recommendation).toBe(
      'escalate',
    );
  });

  it.each([
    'AGENTS.md',
    '.github/workflows/ci.yml',
    'package-lock.json',
    'docs/governance.md',
    'src/../AGENTS.md',
    '/tmp/file.ts',
  ])('escalates protected or invalid scope %s', (path) => {
    const input = ticket();
    input.affectedPaths = [path];
    expect(assess(input, updatedAt, 'open')).toMatchObject({
      protectedScope: true,
      recommendation: 'escalate',
    });
  });

  it('rejects missing scope, malformed reports and stale issue observations', () => {
    const input = ticket();
    input.affectedPaths = [];
    expect(assess(input, updatedAt, 'open').recommendation).toBe('escalate');
    expect(() => assess({}, updatedAt, 'open')).toThrow();
    expect(() =>
      assess({ ...ticket(), risk: 'low' }, updatedAt, 'open'),
    ).toThrow();
    expect(() => assess(ticket(), '2026-12-26T00:00:00Z', 'open')).toThrow(
      'reassessment required',
    );
    const invalid = ticket();
    invalid.requirements.problem = { status: 'ok', evidence: '' };
    expect(() => assess(invalid, updatedAt, 'open')).toThrow();
  });

  it('requires exactly one complete output; rejects duplicate and fallback items', () => {
    const report = {
      type: 'record_assessment',
      assessment: JSON.stringify(ticket()),
    };
    expect(extractAssessment({ items: [report] })).toEqual(ticket());
    for (const items of [
      [],
      [report, report],
      [report, { type: 'report_incomplete', reason: 'Evidence unavailable' }],
      [{ type: 'record_assessment', assessment: '{invalid' }],
    ]) {
      expect(() => extractAssessment({ items })).toThrow();
    }
  });

  it.each([
    '0',
    '-1',
    '1; echo secret',
    '1\n2',
    '1e2',
    'https://example.com',
    '01',
  ])('rejects unsafe issue input %s', (input) =>
    expect(() => issueNumber(input)).toThrow(),
  );
  it('accepts only positive decimal issue numbers', () => {
    expect(issueNumber('4')).toBe(4);
  });

  it('runs directly on Node 26 and rejects invalid input before any API read', () => {
    const result = spawnSync(
      process.execPath,
      ['.github/scripts/record-assessment.ts'],
      {
        env: { ISSUE_NUMBER: '4; execute-untrusted-command' },
        encoding: 'utf8',
      },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      'Issue number must be a positive decimal integer',
    );
    expect(result.stdout).toBe('');
  });
});

describe('compiled assessment boundary', () => {
  const compiled = readFileSync(
    '.github/workflows/ticket-assessment.lock.yml',
    'utf8',
  );
  const source = readFileSync('.github/workflows/ticket-assessment.md', 'utf8');

  it('has no automatic triggers, repository writes or unpinned actions', () => {
    expect(compiled).toContain('workflow_dispatch:');
    expect(compiled).not.toMatch(
      /^\s{2}(issues|push|pull_request|schedule|issue_comment):/m,
    );
    const writes = compiled.match(/^\s+[\w-]+: write\b.*$/gm) ?? [];
    // Framework-only OIDC authentication; no GitHub repository mutation scopes.
    expect(
      writes.every((line) => line.trim().startsWith('id-token: write')),
    ).toBe(true);
    for (const action of compiled.matchAll(/uses: ([^\s]+)\s+#/g)) {
      expect(action[1]).toMatch(/@[a-f0-9]{40}$/);
    }
    expect(compiled).not.toContain('persist-credentials: true');
    expect(source).toContain('bash: []');
    expect(source).toContain('checkout: false');
    expect(source).toContain('github: false');
    expect(source).toContain('read-assessment-context:');
    expect(compiled).not.toContain('ghcr.io/github/github-mcp-server');
    expect(source).not.toMatch(
      /\n\s{2}(add-comment|assign-to-agent|create-agent-session):/,
    );
  });
});
