import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  admit,
  assignOnce,
  digest,
  LIVE_ASSIGNMENT,
  repository,
  readExecutionHistory,
  referenceReview,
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
function referenceFixture(number = 8) {
  return {
    __typename: 'CrossReferencedEvent',
    id: `event-${number}`,
    isCrossRepository: false,
    willCloseTarget: false,
    source: {
      __typename: 'PullRequest',
      id: `pr-${number}`,
      number,
      url: `https://github.com/${repository}/pull/${number}`,
      repository: { nameWithOwner: repository },
      title: 'Calibration infrastructure',
      body: 'Records assessment evidence.',
      state: 'MERGED',
      updatedAt: '2026-12-27T05:00:00Z',
      headRefOid: 'b'.repeat(40),
      author: { login: 'thinktankwebuser', __typename: 'User' },
      closingIssuesReferences: {
        nodes: [] as unknown[],
        pageInfo: { hasNextPage: false },
      },
    },
  };
}
function historyFixture(nodes: unknown[] = []) {
  return {
    data: {
      repository: {
        nameWithOwner: repository,
        issue: {
          number: 7,
          url: `https://github.com/${repository}/issues/7`,
          timelineItems: { nodes, pageInfo: { hasNextPage: false } },
        },
      },
    },
  };
}
describe('informational reference review', () => {
  it('uses a stable reference order for the review digest', () => {
    const e = fixture();
    e.timeline = [referenceFixture(9), referenceFixture(8)];
    const first = referenceReview(e);
    e.timeline.reverse();
    expect(referenceReview(e)).toEqual(first);
  });
  it('rejects duplicate reference identities', () => {
    const e = fixture();
    e.timeline = [referenceFixture(), referenceFixture()];
    expect(() => referenceReview(e)).toThrow('Duplicate reference evidence');
  });
  it('requires exact maintainer confirmation for informational PRs like #8 and #9', () => {
    const e = fixture();
    e.timeline = [referenceFixture(8), referenceFixture(9)];
    expect(() => admit(e)).toThrow(
      'Explicit informational-reference review required',
    );
    e.informationalReferencesSha256 = referenceReview(e).sha256;
    expect(admit(e)).toMatchObject({
      eligible: true,
      liveAssignmentEnabled: false,
      informationalReferenceReview: {
        references: [{ number: 8 }, { number: 9 }],
      },
    });
    e.actor = 'attacker';
    expect(() => admit(e)).toThrow('Verified maintainer');
  });
  it('does not special-case the assessed issue number', () => {
    const e = fixture();
    e.issue.number = 42;
    e.report.issueNumber = 42;
    e.report.issueUrl = `https://github.com/${repository}/issues/42`;
    e.timeline = [referenceFixture(20)];
    e.informationalReferencesSha256 = referenceReview(e).sha256;
    expect(admit(e).issueNumber).toBe(42);
  });
  it('does not infer that an unlinked implementation PR is informational', () => {
    const e = fixture(),
      ref = referenceFixture();
    ref.source.title = 'Implement the requested enhancement';
    e.timeline = [ref];
    expect(() => admit(e)).toThrow('Explicit informational-reference review');
  });
  it.each(['OPEN', 'CLOSED', 'MERGED'])(
    'rejects genuine closing PRs in state %s even with confirmation',
    (state) => {
      const e = fixture(),
        ref = referenceFixture();
      e.timeline = [ref];
      e.informationalReferencesSha256 = referenceReview(e).sha256;
      ref.source.state = state;
      ref.willCloseTarget = true;
      expect(() => admit(e)).toThrow('Closing');
    },
  );
  it('rejects closing-issue metadata independently of willCloseTarget', () => {
    const e = fixture(),
      ref = referenceFixture();
    e.timeline = [ref];
    e.informationalReferencesSha256 = referenceReview(e).sha256;
    ref.source.closingIssuesReferences.nodes = [
      { number: 7, repository: { nameWithOwner: repository } },
    ];
    expect(() => admit(e)).toThrow('Linked implementation PR');
  });
  it.each(['AssignedEvent', 'ConnectedEvent'])(
    'never overrides prior %s',
    (__typename) => {
      const e = fixture();
      e.timeline = [referenceFixture()];
      e.informationalReferencesSha256 = referenceReview(e).sha256;
      e.timeline.push({ __typename });
      expect(() => admit(e)).toThrow('Previous execution or linked work');
    },
  );
  it.each([
    'missing closure flag',
    'cross repository',
    'open PR',
    'closed PR',
    'bot PR',
    'issue source',
    'partial closing links',
    'missing source',
    'missing author',
    'null closing target',
  ])('fails closed for %s', (scenario) => {
    const e = fixture(),
      ref = referenceFixture();
    e.timeline = [ref];
    e.informationalReferencesSha256 = referenceReview(e).sha256;
    if (scenario === 'missing closure flag')
      delete (ref as Record<string, unknown>).willCloseTarget;
    if (scenario === 'cross repository') ref.isCrossRepository = true;
    if (scenario === 'open PR') ref.source.state = 'OPEN';
    if (scenario === 'closed PR') ref.source.state = 'CLOSED';
    if (scenario === 'bot PR') ref.source.author.__typename = 'Bot';
    if (scenario === 'issue source') ref.source.__typename = 'Issue';
    if (scenario === 'partial closing links')
      ref.source.closingIssuesReferences.pageInfo.hasNextPage = true;
    if (scenario === 'missing source')
      delete (ref as Record<string, unknown>).source;
    if (scenario === 'missing author')
      delete (ref.source as Record<string, unknown>).author;
    if (scenario === 'null closing target')
      ref.source.closingIssuesReferences.nodes = [null];
    expect(() => admit(e)).toThrow();
  });
  it.each([
    'head',
    'body',
    'title',
    'updatedAt',
    'new reference',
    'issue revision',
    'main revision',
    'removed reference',
  ])('invalidates confirmation after changed %s', (scenario) => {
    const e = fixture(),
      ref = referenceFixture();
    e.timeline = [ref];
    e.informationalReferencesSha256 = referenceReview(e).sha256;
    if (scenario === 'head') ref.source.headRefOid = 'c'.repeat(40);
    if (scenario === 'body') ref.source.body = 'Changed meaning';
    if (scenario === 'title') ref.source.title = 'Changed title';
    if (scenario === 'updatedAt') ref.source.updatedAt = '2026-12-27T06:00:00Z';
    if (scenario === 'new reference') e.timeline.push(referenceFixture(9));
    if (scenario === 'issue revision') e.issue.body = 'Changed issue';
    if (scenario === 'main revision') e.mainSha = 'c'.repeat(40);
    if (scenario === 'removed reference') e.timeline = [];
    expect(() => admit(e)).toThrow('informational-reference review');
  });
  it('rejects GraphQL errors and incomplete or mismatched history', async () => {
    const good = historyFixture([referenceFixture()]);
    const api = vi.fn().mockResolvedValue(good);
    expect(await readExecutionHistory(api, 7)).toEqual([referenceFixture()]);
    expect(api.mock.calls[0]?.[2]).toMatchObject({ variables: { number: 7 } });
    for (const response of [
      { ...good, errors: [{ message: 'partial result' }] },
      { data: { repository: null } },
      historyFixture([null]),
      {
        data: {
          repository: { ...good.data.repository, nameWithOwner: 'other/repo' },
        },
      },
      {
        data: {
          repository: {
            ...good.data.repository,
            issue: { ...good.data.repository.issue, number: 8 },
          },
        },
      },
      {
        data: {
          repository: {
            ...good.data.repository,
            issue: {
              ...good.data.repository.issue,
              timelineItems: { nodes: [], pageInfo: { hasNextPage: true } },
            },
          },
        },
      },
    ]) {
      await expect(
        readExecutionHistory(vi.fn().mockResolvedValue(response), 7),
      ).rejects.toThrow();
    }
  });
});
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
  it.each([undefined, 'false', 'TRUE', 'true'])(
    'requires exact explicit runtime activation (%s)',
    async (value) => {
      vi.stubEnv('LIVE_ASSIGNMENT_ENABLED', value);
      vi.resetModules();
      try {
        const module = await import('../.github/scripts/admit-ticket.js');
        expect(module.LIVE_ASSIGNMENT).toBe(value === 'true');
      } finally {
        vi.unstubAllEnvs();
        vi.resetModules();
      }
    },
  );
  it('performs no API calls when disabled', async () => {
    const api = vi.fn();
    await expect(assignOnce(api, fixture(), LIVE_ASSIGNMENT)).rejects.toThrow(
      'disabled',
    );
    expect(api).not.toHaveBeenCalled();
  });
  function actorsFixture() {
    return {
      data: {
        repository: {
          nameWithOwner: repository,
          suggestedActors: {
            nodes: [
              { login: 'copilot-swe-agent', __typename: 'Bot', id: 'BOT_ID' },
            ],
            pageInfo: { hasNextPage: false },
          },
        },
      },
    };
  }
  function apiFixture(e: Evidence) {
    let reserved = false;
    let assigned = false;
    let reservationBody: unknown;
    return vi.fn((path: string, method = 'GET', body?: unknown) =>
      Promise.resolve(
        (() => {
          if (path === '/user')
            return { login: 'thinktankwebuser', type: 'User', id: 1234 };
          if (path === '/graphql')
            return (body as { query: string }).query.includes('timelineItems')
              ? historyFixture(e.timeline)
              : actorsFixture();
          if (path.endsWith('/comments?per_page=100'))
            return reserved
              ? [
                  {
                    id: 999,
                    body: reservationBody,
                    user: { id: 1234, login: 'thinktankwebuser', type: 'User' },
                  },
                ]
              : [];
          if (path.endsWith('/commits/main')) return { sha: e.mainSha };
          if (path.endsWith('/comments') && method === 'POST') {
            reserved = true;
            reservationBody = (body as { body: string }).body;
            return { id: 999 };
          }
          if (path.endsWith('/assignees') && method === 'POST') {
            assigned = true;
            return {
              assignees: [{ login: 'Copilot', type: 'Bot', node_id: 'BOT_ID' }],
            };
          }
          return {
            ...e.issue,
            comments: reserved ? 1 : 0,
            assignees: assigned
              ? [{ login: 'Copilot', type: 'Bot', node_id: 'BOT_ID' }]
              : [],
          };
        })(),
      ),
    );
  }
  it('reserves before assigning exactly once', async () => {
    const e = fixture(),
      api = apiFixture(e);
    await assignOnce(api, e, true);
    const writes = api.mock.calls.filter(
      (c) => c[1] === 'POST' && c[0] !== '/graphql',
    );
    expect(writes.map((c) => c[0])).toEqual([
      `/repos/${repository}/issues/7/comments`,
      `/repos/${repository}/issues/7/assignees`,
    ]);
  });
  it.each([
    'delayed visibility',
    'transient read failure',
    'timeout',
    'HTTP failure',
    'malformed POST',
    'incomplete POST',
    'wrong POST identity',
  ])(
    'confirms persisted assignment after %s without repeating POST',
    async (scenario) => {
      const e = fixture(),
        base = apiFixture(e);
      let posted = false;
      let reads = 0;
      const logs = vi.spyOn(console, 'info').mockImplementation(() => {});
      const api = vi.fn(
        async (path: string, method?: string, body?: unknown) => {
          if (path.endsWith('/assignees') && method === 'POST') {
            posted = true;
            // Persist the write independently of its response being lost or unusable.
            const result = await base(path, method, body);
            if (scenario === 'timeout' || scenario === 'HTTP failure')
              throw new Error('secret-token raw response content');
            if (scenario === 'malformed POST') return null;
            if (scenario === 'incomplete POST') return { assignees: [] };
            if (scenario === 'wrong POST identity')
              return { assignees: [{ type: 'User', node_id: 'OTHER' }] };
            return result;
          }
          const result = await base(path, method, body);
          if (posted && path.endsWith('/issues/7')) {
            reads++;
            if (scenario === 'transient read failure' && reads === 1)
              throw new Error('read timeout');
            if (scenario === 'delayed visibility' && reads < 3)
              return { ...e.issue, comments: 1 };
          }
          return result;
        },
      );
      try {
        await assignOnce(api, e, true);
        expect(reads).toBe(
          scenario === 'delayed visibility'
            ? 3
            : scenario === 'transient read failure'
              ? 2
              : 1,
        );
        expect(
          api.mock.calls.filter(
            ([path, method]) =>
              path.endsWith('/assignees') && method === 'POST',
          ),
        ).toHaveLength(1);
        expect(JSON.stringify(logs.mock.calls)).not.toContain('secret-token');
        expect(JSON.stringify(logs.mock.calls)).not.toContain(
          String(e.issue.body),
        );
        await expect(assignOnce(api, e, true)).rejects.toThrow('reservation');
        expect(
          api.mock.calls.filter(
            ([path, method]) =>
              path.endsWith('/assignees') && method === 'POST',
          ),
        ).toHaveLength(1);
      } finally {
        logs.mockRestore();
      }
    },
  );
  it.each(['unavailable', 'malformed', 'wrong issue', 'missing assignees'])(
    'bounds reconciliation when persisted evidence is %s',
    async (scenario) => {
      const e = fixture(),
        base = apiFixture(e);
      let posted = false;
      let reads = 0;
      const api = vi.fn(
        async (path: string, method?: string, body?: unknown) => {
          const result = await base(path, method, body);
          if (path.endsWith('/assignees') && method === 'POST') posted = true;
          if (posted && path.endsWith('/issues/7')) {
            reads++;
            if (scenario === 'unavailable') throw new Error('read timeout');
            if (scenario === 'malformed') return null;
            if (scenario === 'wrong issue') return { ...result, number: 8 };
            return { number: 7 };
          }
          return result;
        },
      );
      await expect(assignOnce(api, e, true)).rejects.toThrow(
        'Assignment outcome uncertain',
      );
      expect(reads).toBe(3);
      expect(
        api.mock.calls.filter(
          ([path, method]) => path.endsWith('/assignees') && method === 'POST',
        ),
      ).toHaveLength(1);
    },
  );
  it.each([
    { login: 'Copilot', type: 'Bot', node_id: 'OTHER_BOT' },
    { login: 'copilot-swe-agent[bot]', type: 'Bot' },
    { login: 'Copilot', type: 'User', node_id: 'BOT_ID' },
  ])('rejects an unverified assignment identity: %j', async (assignee) => {
    const e = fixture(),
      base = apiFixture(e);
    let posted = false;
    const api = vi.fn(async (path: string, method?: string, body?: unknown) => {
      const result = await base(path, method, body);
      if (path.endsWith('/assignees') && method === 'POST') posted = true;
      return posted && path.endsWith('/issues/7')
        ? { ...e.issue, comments: 1, assignees: [assignee] }
        : result;
    });
    await expect(assignOnce(api, e, true)).rejects.toThrow(
      'Assignment outcome uncertain',
    );
    // Retain the reservation: a second invocation must not assign again.
    await expect(assignOnce(api, e, true)).rejects.toThrow('reservation');
    expect(
      api.mock.calls.filter(
        ([path, method]) => path.endsWith('/assignees') && method === 'POST',
      ),
    ).toHaveLength(1);
  });
  it.each<[string, unknown]>([
    [
      'GraphQL errors',
      { ...actorsFixture(), errors: [{ message: 'partial failure' }] },
    ],
    ['missing repository', { data: { repository: null } }],
    ['missing actors', { data: { repository: { nameWithOwner: repository } } }],
    [
      'missing pagination',
      {
        data: {
          repository: {
            nameWithOwner: repository,
            suggestedActors: { nodes: [] },
          },
        },
      },
    ],
    [
      'wrong repository',
      {
        data: {
          repository: {
            ...actorsFixture().data.repository,
            nameWithOwner: 'other/repo',
          },
        },
      },
    ],
    [
      'incomplete pagination',
      {
        data: {
          repository: {
            ...actorsFixture().data.repository,
            suggestedActors: {
              ...actorsFixture().data.repository.suggestedActors,
              pageInfo: { hasNextPage: true },
            },
          },
        },
      },
    ],
    ...(
      [
        ['absent bot', []],
        [
          'wrong REST login',
          [
            {
              login: 'copilot-swe-agent[bot]',
              __typename: 'Bot',
              id: 'BOT_ID',
            },
          ],
        ],
        [
          'user impersonation',
          [{ login: 'copilot-swe-agent', __typename: 'User', id: 'BOT_ID' }],
        ],
        ['missing bot ID', [{ login: 'copilot-swe-agent', __typename: 'Bot' }]],
        ['null node', [null]],
        [
          'duplicate identity',
          [
            ...actorsFixture().data.repository.suggestedActors.nodes,
            ...actorsFixture().data.repository.suggestedActors.nodes,
          ],
        ],
      ] satisfies [string, unknown[]][]
    ).map(([name, nodes]): [string, unknown] => [
      name,
      {
        data: {
          repository: {
            nameWithOwner: repository,
            suggestedActors: { nodes, pageInfo: { hasNextPage: false } },
          },
        },
      },
    ]),
  ])('rejects eligibility evidence: %s', async (_name, response) => {
    const e = fixture(),
      base = apiFixture(e);
    const api = vi.fn((path: string, method?: string, body?: unknown) =>
      path === '/graphql'
        ? Promise.resolve(response)
        : base(path, method, body),
    );
    await expect(assignOnce(api, e, true)).rejects.toThrow();
    expect(api.mock.calls.some(([path]) => path.includes('/comments'))).toBe(
      false,
    );
    const query: unknown = expect.stringContaining(
      'suggestedActors(capabilities: [CAN_BE_ASSIGNED], first: 100)',
    );
    expect(api).toHaveBeenCalledWith('/graphql', 'POST', { query });
  });
  it.each([
    'missing',
    'edited',
    'replaced',
    'wrong author ID',
    'wrong author login',
    'wrong author type',
    'additional comment',
  ])(
    'rejects a %s reservation even when the issue comment count is one',
    async (scenario) => {
      const e = fixture(),
        base = apiFixture(e);
      const api = vi.fn(
        async (path: string, method?: string, body?: unknown) => {
          const result = await base(path, method, body);
          if (!path.endsWith('/comments?per_page=100')) return result;
          const comments = result as {
            id: number;
            body: string;
            user: { id: number; login: string; type: string };
          }[];
          const comment = comments[0]!;
          if (scenario === 'missing') return [];
          if (scenario === 'edited') comment.body = 'Unassessed instructions';
          if (scenario === 'replaced') comment.id = 666;
          if (scenario === 'wrong author ID') comment.user.id = 666;
          if (scenario === 'wrong author login') comment.user.login = 'other';
          if (scenario === 'wrong author type') comment.user.type = 'Bot';
          if (scenario === 'additional comment') comments.push(comment);
          return comments;
        },
      );
      await expect(assignOnce(api, e, true)).rejects.toThrow('reservation');
      expect(api.mock.calls.some(([path]) => path.endsWith('/assignees'))).toBe(
        false,
      );
    },
  );
  it('refuses a stale issue before reserving or assigning', async () => {
    const e = fixture(),
      base = apiFixture(e);
    const api = vi.fn(async (path: string, method?: string, body?: unknown) => {
      const result = await base(path, method, body);
      return path.endsWith('/issues/7')
        ? { ...e.issue, body: 'edited' }
        : result;
    });
    await expect(assignOnce(api, e, true)).rejects.toThrow('revision');
    expect(
      api.mock.calls.filter((c) => c[1] === 'POST' && c[0] !== '/graphql'),
    ).toHaveLength(0);
  });
  it.each(['previous agent assignment', 'changed informational PR'])(
    'rechecks %s before reservation',
    async (scenario) => {
      const e = fixture();
      if (scenario === 'changed informational PR') {
        e.timeline = [referenceFixture()];
        e.informationalReferencesSha256 = referenceReview(e).sha256;
      }
      const base = apiFixture(e);
      const api = vi.fn((path: string, method?: string, body?: unknown) => {
        if (
          path === '/graphql' &&
          (body as { query: string }).query.includes('timelineItems')
        ) {
          const ref = referenceFixture();
          ref.source.body = 'Changed after authorization';
          return Promise.resolve(
            historyFixture(
              scenario === 'previous agent assignment'
                ? [
                    {
                      __typename: 'AssignedEvent',
                      id: 'previous-agent-assignment',
                    },
                  ]
                : [ref],
            ),
          );
        }
        return base(path, method, body);
      });
      await expect(assignOnce(api, e, true)).rejects.toThrow();
      expect(
        api.mock.calls.filter((c) => c[1] === 'POST' && c[0] !== '/graphql'),
      ).toHaveLength(0);
    },
  );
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
      return await base(path, method, body);
    });
    await expect(assignOnce(api, e, true)).rejects.toThrow(
      'Assignment outcome uncertain',
    );
    expect(
      api.mock.calls.filter((c) => c[1] === 'POST' && c[0] !== '/graphql'),
    ).toHaveLength(2);
    // A new invocation with even the original eligible evidence must see the
    // durable reservation and refuse a second reservation or assignment.
    await expect(assignOnce(api, e, true)).rejects.toThrow('reservation');
    expect(
      api.mock.calls.filter((c) => c[1] === 'POST' && c[0] !== '/graphql'),
    ).toHaveLength(2);
  });
  it('defaults to read-only admission and isolates opt-in live assignment', () => {
    const workflow = readFileSync(
      '.github/workflows/ticket-admission.yml',
      'utf8',
    );
    expect(workflow.split('  assign:')[0]).not.toContain('secrets.');
    expect(workflow).toContain(
      "if: ${{ inputs.live_assignment && vars.LIVE_ASSIGNMENT_ENABLED == 'true' }}",
    );
    expect(workflow).toMatch(/live_assignment:[\s\S]*?default: false/);
    expect(workflow.split('  assign:')[0]).not.toContain(
      'LIVE_ASSIGNMENT_ENABLED:',
    );
    expect(workflow).toContain('environment: copilot-assignment');
    expect(workflow).toContain(
      'LIVE_ASSIGNMENT_ENABLED: ${{ vars.LIVE_ASSIGNMENT_ENABLED }}',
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
