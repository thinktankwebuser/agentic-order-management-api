import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Run only in the ordinary, read-only CI job: no inference credential or API calls.
assert(
  !process.env.COPILOT_GITHUB_TOKEN,
  'Inference credentials must be absent',
);
const temporary = process.env.RUNNER_TEMP;
assert(temporary, 'RUNNER_TEMP is required');
const compiled = readFileSync(
  '.github/workflows/ticket-assessment.lock.yml',
  'utf8',
);
const manifestLine = compiled
  .split('\n')
  .find((line) => line.startsWith('# gh-aw-manifest: '));
assert(manifestLine);
const manifest = JSON.parse(
  manifestLine.slice('# gh-aw-manifest: '.length),
) as {
  containers: { image: string; pinned_image: string }[];
};
const image = manifest.containers.find(
  (entry) => entry.image === 'ghcr.io/github/gh-aw-node',
)?.pinned_image;
assert(
  image && /^ghcr\.io\/github\/gh-aw-node@sha256:[a-f0-9]{64}$/.test(image),
);

// Materialize the actual compiler-generated manifest, shim and context handler.
for (const name of [
  'Write MCP Scripts Config',
  'Write MCP Scripts Tool Files',
]) {
  const step = compiled
    .split(`      - name: ${name}\n`)[1]
    ?.split('\n      - name: ')[0];
  const run = step?.split('        run: |\n')[1]?.replace(/^ {10}/gm, '');
  assert(run, `Missing generated step: ${name}`);
  const result = spawnSync('bash', ['-e', '-c', run], {
    encoding: 'utf8',
    timeout: 10_000,
  });
  assert.equal(result.status, 0, result.stderr);
}

// The token is deliberately unusable. The tool call below must reject locally.
const env = {
  ...process.env,
  GH_AW_MCP_SCRIPTS_PORT: '3000',
  GH_AW_MCP_SCRIPTS_API_KEY: 'startup-smoke-only-not-a-credential',
  GH_AW_MCP_SCRIPTS_ENV_23_READ_ASSESSMENT_CONTEXT_ASSESSMENT_REPOSITORY:
    'thinktankwebuser/agentic-order-management-api',
  GH_AW_MCP_SCRIPTS_ENV_23_READ_ASSESSMENT_CONTEXT_ASSESSMENT_SHA: 'a'.repeat(
    40,
  ),
  GH_AW_MCP_SCRIPTS_ENV_23_READ_ASSESSMENT_CONTEXT_ASSESSMENT_ISSUE_NUMBER: '7',
  GH_AW_MCP_SCRIPTS_ENV_23_READ_ASSESSMENT_CONTEXT_GH_TOKEN:
    'unusable-smoke-placeholder',
};
const started = spawnSync(
  'bash',
  [`${temporary}/gh-aw/actions/start_mcp_scripts_server.sh`],
  {
    env,
    encoding: 'utf8',
    timeout: 30_000,
  },
);
const pid = /Started mcp-scripts MCP server with PID ([0-9]+)/.exec(
  started.stdout,
)?.[1];
try {
  console.log(started.stdout);
  assert.equal(started.status, 0, started.stderr);
  // Same bridge and host-gateway mapping as the assessment's MCP gateway.
  const client = String.raw`
    const assert = require('node:assert/strict');
    const url = 'http://host.docker.internal:3000';
    async function request(method, params = {}, headers = {}) {
      return fetch(url, { method: 'POST', signal: AbortSignal.timeout(5000),
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({jsonrpc:'2.0', id:1, method, params}) });
    }
    (async () => {
      assert.equal((await fetch(url + '/health')).status, 200);
      assert.equal((await request('tools/list')).status, 401);
      const headers = {Authorization: 'startup-smoke-only-not-a-credential'};
      assert.equal((await request('tools/list', {}, {...headers, Origin:'https://example.invalid'})).status, 403);
      const listed = await request('tools/list', {}, headers);
      assert.equal(listed.status, 200);
      const tools = (await listed.json()).result.tools;
      assert.deepEqual(tools.map(tool => tool.name), ['read_assessment_context']);
      const rejected = await request('tools/call', {
        name:'read_assessment_context', arguments:{document:'../AGENTS.md'}
      }, headers);
      const result = await rejected.json();
      assert.match(JSON.stringify(result), /outside assessment scope/);
      assert(result.error || result.result?.isError);
      console.log('PASS: Docker bridge health, authenticated MCP tool discovery, Origin rejection and scoped handler rejection; no inference.');
    })().catch(error => { console.error(error); process.exitCode = 1; });
  `;
  const checked = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '--add-host',
      'host.docker.internal:host-gateway',
      '--network',
      'bridge',
      '--entrypoint',
      'node',
      image,
      '-e',
      client,
    ],
    { encoding: 'utf8', timeout: 90_000 },
  );
  console.log(checked.stdout);
  assert.equal(checked.status, 0, checked.stderr);
} finally {
  if (pid) process.kill(Number(pid), 'SIGTERM');
}
