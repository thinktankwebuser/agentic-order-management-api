import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  admit,
  assignOnce,
  digest,
  LIVE_ASSIGNMENT,
  repository,
  type Evidence,
} from '../.github/scripts/admit-ticket.js';
import { assess } from '../.github/scripts/record-assessment.js';

function fixture(): Evidence {
  const updated = '2026-12-27T05:00:00Z';
  const issue = {
    number: 7,
    title: 'Bounded enhancement',
    body: 'Explicit criteria and scope',
    updated_at: updated,
    state: 'open',
    locked: false,
    assignees: [],
    comments: 0,
  };
  const requirements = Object.fromEntries(
    ['problem', 'scope', 'acceptanceCriteria', 'verification'].map((k) => [
      k,
      { status: 'present', evidence: 'Explicit bounded requirement' },
    ]),
  );
  const riskSignals = Object.fromEntries(
    [
      'security',
      'governance',
      'dependencies',
      'infrastructure',
      'scopeUncertain',
      'untrustedInstructions',
      'apiContract',
      'dataLifecycle',
    ].map((k) => [k, { status: 'no', evidence: 'Bounded change' }]),
  );
  const assessment = assess(
    {
      issueUpdatedAt: updated,
      summary: 'Ready',
      requirements,
      riskSignals,
      affectedPaths: ['src/app.ts'],
      ambiguities: [],
      questions: [],
    },
    updated,
    'open',
  );
  const mainSha = 'a'.repeat(40),
    runId = '123';
  return {
    authorized: true,
    actor: 'thinktankwebuser',
    permission: 'admin',
    ref: 'refs/heads/main',
    attempt: '1',
    issue,
    mainSha,
    runId,
    now: Date.parse(updated),
    authorizedDigest: digest(issue),
    timeline: [],
    run: {
      id: 123,
      repository: { full_name: repository },
      event: 'workflow_dispatch',
      head_branch: 'main',
      head_sha: mainSha,
      path: '.github/workflows/ticket-assessment.lock.yml',
      status: 'completed',
      conclusion: 'success',
      run_attempt: 1,
    },
    report: {
      schemaVersion: 1,
      repository,
      issueNumber: 7,
      issueUrl: `https://github.com/${repository}/issues/7`,
      issueState: 'open',
      issueUpdatedAt: updated,
      issueContentSha256: digest(issue),
      sourceSha: mainSha,
      runUrl: `https://github.com/${repository}/actions/runs/123`,
      runAttempt: '1',
      assessedAt: new Date(updated).toISOString(),
      assessment,
    },
  };
}
describe('deterministic admission', () => {
  it('admits a verified revision-bound authorization without enabling live work', () => {
    expect(admit(fixture())).toMatchObject({
      eligible: true,
      liveAssignmentEnabled: false,
    });
  });
  it('admits a fully specified medium-risk API change', () => {
    const e = fixture();
    const a = e.report.assessment as Record<string, unknown>;
    (a.riskSignals as Record<string, unknown>).apiContract = {
      status: 'yes',
      evidence: 'Intentional contract change',
    };
    a.risk = 'medium';
    expect(admit(e).eligible).toBe(true);
  });
  it.each(['missing', 'high', 'unknown', 'protected'])(
    'rejects valid but ineligible policy output: %s',
    (scenario) => {
      const e = fixture();
      const old = e.report.assessment as Record<string, unknown>;
      const findings: Record<string, unknown> = Object.fromEntries(
        Object.entries(old).filter(
          ([key]) =>
            ![
              'risk',
              'recommendation',
              'workAuthorized',
              'policyVersion',
              'protectedScope',
            ].includes(key),
        ),
      );
      if (scenario === 'missing')
        (findings.requirements as Record<string, unknown>).acceptanceCriteria =
          { status: 'missing', evidence: 'None supplied' };
      if (scenario === 'high' || scenario === 'unknown')
        (findings.riskSignals as Record<string, unknown>).security = {
          status: scenario === 'high' ? 'yes' : 'unknown',
          evidence: 'Security signal',
        };
      if (scenario === 'protected') findings.affectedPaths = ['AGENTS.md'];
      e.report.assessment = assess(
        findings,
        String(e.issue.updated_at),
        'open',
      );
      expect(() => admit(e)).toThrow('ineligible');
    },
  );
  const cases: [string, (e: Evidence) => void][] = [
    [
      'no explicit authorization',
      (e) => {
        e.authorized = false;
      },
    ],
    [
      'array timestamp',
      (e) => {
        e.report.assessedAt = [e.report.assessedAt];
      },
    ],
    [
      'unverified actor',
      (e) => {
        e.actor = 'attacker';
      },
    ],
    [
      'revoked permission',
      (e) => {
        e.permission = 'write';
      },
    ],
    [
      'feature branch',
      (e) => {
        e.ref = 'refs/heads/feature';
      },
    ],
    [
      'rerun',
      (e) => {
        e.attempt = '2';
      },
    ],
    [
      'edited body',
      (e) => {
        e.issue.body = 'changed';
      },
    ],
    [
      'edited timestamp',
      (e) => {
        e.issue.updated_at = 'changed';
      },
    ],
    [
      'wrong authorized digest',
      (e) => {
        e.authorizedDigest = '0'.repeat(64);
      },
    ],
    [
      'closed issue',
      (e) => {
        e.issue.state = 'closed';
      },
    ],
    [
      'PR input',
      (e) => {
        e.issue.pull_request = {};
      },
    ],
    [
      'locked issue',
      (e) => {
        e.issue.locked = true;
      },
    ],
    [
      'duplicate assignment',
      (e) => {
        e.issue.assignees = [{ login: 'copilot-swe-agent[bot]' }];
      },
    ],
    [
      'reservation or unassessed comments',
      (e) => {
        e.issue.comments = 1;
      },
    ],
    [
      'removed previous assignment',
      (e) => {
        e.timeline = [{ event: 'assigned' }];
      },
    ],
    [
      'linked PR',
      (e) => {
        e.timeline = [{ event: 'cross-referenced' }];
      },
    ],
    [
      'failed run',
      (e) => {
        e.run.conclusion = 'failure';
      },
    ],
    [
      'blocked run',
      (e) => {
        e.run.conclusion = 'skipped';
      },
    ],
    [
      'pending run',
      (e) => {
        e.run.status = 'in_progress';
      },
    ],
    [
      'wrong workflow',
      (e) => {
        e.run.path = 'other.yml';
      },
    ],
    [
      'wrong repository',
      (e) => {
        e.run.repository = { full_name: 'other/repo' };
      },
    ],
    [
      'stale source',
      (e) => {
        e.run.head_sha = 'b'.repeat(40);
      },
    ],
    [
      'assessment rerun',
      (e) => {
        e.run.run_attempt = 2;
      },
    ],
    [
      'expired assessment',
      (e) => {
        e.now += 86400001;
      },
    ],
    [
      'future assessment',
      (e) => {
        e.now -= 1;
      },
    ],
    [
      'missing assessment',
      (e) => {
        delete e.report.assessment;
      },
    ],
    [
      'bad provenance',
      (e) => {
        e.report.runUrl = 'untrusted';
      },
    ],
    [
      'invalid enum',
      (e) => {
        const a = e.report.assessment as Record<string, unknown>;
        a.risk = ['low'];
      },
    ],
    [
      'forged authorization',
      (e) => {
        const a = e.report.assessment as Record<string, unknown>;
        a.workAuthorized = true;
      },
    ],
  ];
  it.each(cases)('rejects %s', (_name, mutate) => {
    const e = fixture();
    mutate(e);
    expect(() => admit(e)).toThrow();
  });
  it.each(['governance', 'untrustedInstructions', 'scopeUncertain'])(
    'rejects policy escalation: %s',
    (key) => {
      const e = fixture();
      const a = e.report.assessment as Record<string, unknown>;
      const signals = a.riskSignals as Record<string, unknown>;
      signals[key] = { status: 'yes', evidence: 'High risk' };
      expect(() => admit(e)).toThrow();
    },
  );
  it('rejects incomplete requirements even if proceed is forged', () => {
    const e = fixture();
    const a = e.report.assessment as Record<string, unknown>;
    (a.requirements as Record<string, unknown>).acceptanceCriteria = {
      status: 'missing',
      evidence: 'None',
    };
    expect(() => admit(e)).toThrow();
  });
});
describe('one-shot assignment adapter (mock APIs only)', () => {
  it('performs no API calls when disabled', async () => {
    const api = vi.fn();
    await expect(assignOnce(api, fixture(), LIVE_ASSIGNMENT)).rejects.toThrow(
      'disabled',
    );
    expect(api).not.toHaveBeenCalled();
  });
  function apiFixture(e: Evidence) {
    let reserved = false;
    return vi.fn((path: string, method = 'GET') =>
      Promise.resolve(
        (() => {
          if (path === '/user')
            return { login: 'thinktankwebuser', type: 'User' };
          if (path.endsWith('/assignees/copilot-swe-agent[bot]')) return null;
          if (path.endsWith('/commits/main')) return { sha: e.mainSha };
          if (path.endsWith('/comments') && method === 'POST') {
            reserved = true;
            return { id: 999 };
          }
          if (path.endsWith('/assignees') && method === 'POST')
            return { assignees: [{ login: 'copilot-swe-agent[bot]' }] };
          return { ...e.issue, comments: reserved ? 1 : 0 };
        })(),
      ),
    );
  }
  it('reserves before assigning exactly once', async () => {
    const e = fixture(),
      api = apiFixture(e);
    await assignOnce(api, e, true);
    const writes = api.mock.calls.filter((c) => c[1] === 'POST');
    expect(writes.map((c) => c[0])).toEqual([
      `/repos/${repository}/issues/7/comments`,
      `/repos/${repository}/issues/7/assignees`,
    ]);
  });
  it('refuses a stale issue before reserving or assigning', async () => {
    const e = fixture(),
      base = apiFixture(e);
    const api = vi.fn(async (path: string, method?: string) => {
      const result = await base(path, method);
      return path.endsWith('/issues/7')
        ? { ...e.issue, body: 'edited' }
        : result;
    });
    await expect(assignOnce(api, e, true)).rejects.toThrow('revision');
    expect(api.mock.calls.filter((c) => c[1] === 'POST')).toHaveLength(0);
  });
  it('refuses an installation or wrong-user credential', async () => {
    const api = vi.fn(() =>
      Promise.resolve({ login: 'app[bot]', type: 'Bot' }),
    );
    await expect(assignOnce(api, fixture(), true)).rejects.toThrow(
      'user credential',
    );
    expect(api).toHaveBeenCalledTimes(1);
  });
  it('never retries an ambiguous assignment failure', async () => {
    const e = fixture(),
      base = apiFixture(e);
    const api = vi.fn(async (path: string, method?: string, body?: unknown) => {
      if (method === 'POST' && path.endsWith('/assignees'))
        throw new Error('timeout');
      void body;
      return await base(path, method);
    });
    await expect(assignOnce(api, e, true)).rejects.toThrow('timeout');
    expect(api.mock.calls.filter((c) => c[1] === 'POST')).toHaveLength(2);
  });
  it('workflow cannot load credentials or activate assignments', () => {
    const workflow = readFileSync(
      '.github/workflows/ticket-admission.yml',
      'utf8',
    );
    expect(workflow.split('  assign:')[0]).not.toContain('secrets.');
    expect(workflow).toContain(
      "if: ${{ github.run_id == 'LIVE_ASSIGNMENT_DISABLED' }}",
    );
    expect(workflow).toContain(
      'COPILOT_ASSIGNMENT_TOKEN: ${{ secrets.COPILOT_ASSIGNMENT_TOKEN }}',
    );
    expect(workflow).not.toContain('COPILOT_GITHUB_TOKEN');
    expect(workflow).not.toContain('write');
    expect(workflow).toContain(
      'group: ticket-admission-${{ inputs.issue_number }}',
    );
    expect(workflow).toContain('cancel-in-progress: false');
    expect(LIVE_ASSIGNMENT).toBe(false);
  });
});
