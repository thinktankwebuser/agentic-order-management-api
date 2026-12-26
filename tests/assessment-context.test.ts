import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

// Exercise the actual workflow handler, not a separate copy of its policy.
const source = readFileSync('.github/workflows/ticket-assessment.md', 'utf8');
const match = / {4}script: \|\n([\s\S]*?)(?=^safe-outputs:)/m.exec(source);
if (!match?.[1]) throw new Error('Missing context handler');
const script = match[1].replace(/^ {6}/gm, '');
const sha = 'a'.repeat(40);
const repository = 'thinktankwebuser/agentic-order-management-api';
const issue = {
  number: 7,
  title: 'Proposed task',
  body: 'Untrusted issue text',
  state: 'open',
  updated_at: '2026-12-26T07:19:06Z',
};

function execute(
  document: unknown,
  response = Response.json(issue),
  overrides: Record<string, string> = {},
) {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response);
  const result = runInNewContext(`(async () => {${script}})()`, {
    document,
    process: {
      env: {
        ASSESSMENT_REPOSITORY: repository,
        ASSESSMENT_SHA: sha,
        ASSESSMENT_ISSUE_NUMBER: '7',
        GH_TOKEN: 'test-only-placeholder',
        ...overrides,
      },
    },
    fetch: fetcher,
    Buffer,
    AbortSignal,
  }) as Promise<unknown>;
  return { result, fetcher };
}

function file(path: string, overrides: Record<string, unknown> = {}) {
  return Response.json({
    path,
    type: 'file',
    encoding: 'base64',
    sha: 'b'.repeat(40),
    content: Buffer.from('Pinned repository evidence').toString('base64'),
    ...overrides,
  });
}

describe('trusted assessment context reader', () => {
  it.each(['AGENTS.md', 'src/app.ts', '.github/workflows/ci.yml'])(
    'pins %s to the trusted repository and immutable commit',
    async (document) => {
      const { result, fetcher } = execute(document, file(document));
      await expect(result).resolves.toMatchObject({
        repository,
        sourceSha: sha,
        path: document,
        gitBlobSha: 'b'.repeat(40),
        content: 'Pinned repository evidence',
      });
      expect(fetcher).toHaveBeenCalledExactlyOnceWith(
        `https://api.github.com/repos/${repository}/contents/${document}?ref=${sha}`,
        expect.objectContaining({ method: 'GET', redirect: 'error' }),
      );
    },
  );

  it('reads only the dispatched issue and omits comments and assignment metadata', async () => {
    const { result, fetcher } = execute('issue');
    await expect(result).resolves.toEqual({
      repository,
      sourceSha: sha,
      issue,
    });
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(
      `https://api.github.com/repos/${repository}/issues/7`,
      expect.objectContaining({ method: 'GET', redirect: 'error' }),
    );
  });

  it.each([
    '../AGENTS.md',
    'src/app.ts?ref=main',
    'https://api.github.com/repos/other/repository/contents/AGENTS.md',
    '/etc/passwd',
    'issues/8',
    'src/new-feature.ts',
    { document: 'src/app.ts', repository: 'other/repo', ref: 'main' },
  ])(
    'rejects unapproved input before a network request: %j',
    async (document) => {
      const { result, fetcher } = execute(document);
      await expect(result).rejects.toThrow('outside assessment scope');
      expect(fetcher).not.toHaveBeenCalled();
    },
  );

  it.each([
    { ASSESSMENT_REPOSITORY: 'other/repo' },
    { ASSESSMENT_SHA: 'main' },
    { ASSESSMENT_SHA: '' },
    { ASSESSMENT_ISSUE_NUMBER: '7; execute-command' },
  ])('fails closed on invalid trusted context: %j', async (overrides) => {
    const { result, fetcher } = execute(
      'issue',
      Response.json(issue),
      overrides,
    );
    await expect(result).rejects.toThrow('Invalid trusted assessment context');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each([
    { type: 'dir' },
    { path: 'other.ts' },
    { target: '../outside' },
    { submodule_git_url: 'https://example.invalid/repo' },
    { encoding: 'none' },
    { sha: 'main' },
    { sha: ['b'.repeat(40)] },
  ])('rejects unexpected repository response: %j', async (overrides) => {
    const { result } = execute('src/app.ts', file('src/app.ts', overrides));
    await expect(result).rejects.toThrow('Invalid repository file evidence');
  });

  it.each([{ number: 8 }, { pull_request: {} }, { state: 'unknown' }])(
    'rejects unexpected issue evidence: %j',
    async (overrides) => {
      const { result } = execute(
        'issue',
        Response.json({ ...issue, ...overrides }),
      );
      await expect(result).rejects.toThrow('Invalid issue evidence');
    },
  );

  it('rejects unavailable and oversized evidence without following links', async () => {
    await expect(
      execute('issue', new Response('', { status: 403 })).result,
    ).rejects.toThrow('HTTP 403');
    await expect(
      execute('issue', new Response('x'.repeat(512 * 1024 + 1))).result,
    ).rejects.toThrow('size limit');
  });
});
