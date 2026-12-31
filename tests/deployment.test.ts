import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { smoke } from '../.github/scripts/deployment-smoke.js';
import { buildApp } from '../src/app.js';
import { InMemoryOrderRepository } from '../src/repository.js';

describe('independent deployment smoke', () => {
  it('accepts the actual API over HTTP', async () => {
    const app = await buildApp();
    try {
      const base = await app.listen({ host: '127.0.0.1', port: 0 });
      await smoke(base);
    } finally {
      await app.close();
    }
  });

  it('rejects the existing POC 2 response-only cancellation regression', async () => {
    class DefectiveRepository extends InMemoryOrderRepository {
      override async cancelById(id: string) {
        const order = await this.findById(id);
        return order ? { ...order, status: 'CANCELLED' as const } : undefined;
      }
    }
    const app = await buildApp({ repository: new DefectiveRepository() });
    try {
      const base = await app.listen({ host: '127.0.0.1', port: 0 });
      await expect(smoke(base)).rejects.toThrow(/PENDING/);
    } finally {
      await app.close();
    }
  });
});

describe('one-shot deployment and rollback', () => {
  const directories: string[] = [];
  afterEach(() => {
    for (const directory of directories.splice(0)) {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  function run(options: { failure?: string; bootstrap?: boolean } = {}) {
    const directory = mkdtempSync(join(tmpdir(), 'poc4-'));
    directories.push(directory);
    const log = join(directory, 'commands');
    const stub = (name: string, script: string) =>
      writeFileSync(
        join(directory, name),
        `#!/bin/bash\nset -eu\n${script}\n`,
        {
          mode: 0o700,
        },
      );
    stub(
      'ssh',
      `
if [[ "$1" == -N ]]; then exec sleep 30; fi
echo "ssh $*" >> "$COMMAND_LOG"
command="\${!#}"
if [[ "$command" == 'if test -f '* ]]; then
  if [[ "$BOOTSTRAP" != yes ]]; then printf '%s %s\\n' "$PREVIOUS_SHA" "$PREVIOUS_DIGEST"; fi
elif [[ "$command" == 'docker inspect kamal-proxy' ]]; then
  echo '[{"HostConfig":{"PortBindings":{"80/tcp":[{"HostIp":"127.0.0.1"}]}}}]'
elif [[ "$FAILURE" == identity && "$command" == *"$CANDIDATE_SHA"* && "$command" == *'{{.Image}}'* ]]; then
  exit 1
fi`,
    );
    stub(
      'kamal',
      `
echo "kamal $*" >> "$COMMAND_LOG"
if [[ "$FAILURE" == boot && "$1 $2" == 'app boot' ]]; then exit 1; fi
if [[ "$FAILURE" == rollback && "$1" == rollback ]]; then exit 1; fi`,
    );
    stub('curl', 'exit 0');
    stub(
      'node',
      `
echo smoke >> "$COMMAND_LOG"
count=$(cat "$SMOKE_COUNT" 2>/dev/null || echo 0)
echo $((count + 1)) > "$SMOKE_COUNT"
if [[ "$FAILURE" == smoke || "$FAILURE" == rollback ]]; then
  if [[ "$count" == 0 ]]; then exit 1; fi
fi
if [[ "$FAILURE" == recovery ]]; then exit 1; fi`,
    );
    // deploy.sh deliberately clears credentials for its smoke subprocess; forward
    // test controls through a wrapper, keeping the real script behavior intact.
    const originalNode = readFileSync(join(directory, 'node'), 'utf8');
    writeFileSync(
      join(directory, 'node'),
      originalNode.replace(
        'set -eu',
        `set -eu\nexport COMMAND_LOG='${log}' SMOKE_COUNT='${directory}/count' FAILURE='${options.failure ?? ''}'`,
      ),
    );
    let success = true;
    try {
      execFileSync('bash', ['.github/scripts/deploy.sh'], {
        env: {
          ...process.env,
          PATH: `${directory}:${process.env.PATH ?? ''}`,
          CANDIDATE_SHA: 'b'.repeat(40),
          IMAGE_DIGEST: `sha256:${'d'.repeat(64)}`,
          TRUSTED_SHA: 'e'.repeat(40),
          DEPLOY_HOST: '192.0.2.1',
          DEPLOY_IMAGE: 'owner/repo',
          PREVIOUS_SHA: 'a'.repeat(40),
          PREVIOUS_DIGEST: `sha256:${'c'.repeat(64)}`,
          COMMAND_LOG: log,
          FAILURE: options.failure ?? '',
          BOOTSTRAP: options.bootstrap ? 'yes' : 'no',
          GITHUB_STEP_SUMMARY: join(directory, 'summary'),
        },
        stdio: 'pipe',
        timeout: 5000,
      });
    } catch {
      success = false;
    }
    return { success, log: readFileSync(log, 'utf8') };
  }

  it('promotes a smoke-verified release without rollback', () => {
    const result = run();
    expect(result.success).toBe(true);
    expect(result.log).toContain('mv .kamal/order-api-verified.tmp');
    expect(result.log).not.toContain('kamal rollback');
  });

  it.each(['smoke', 'boot', 'identity'])(
    'rolls back exactly once after %s failure',
    (failure) => {
      const result = run({ failure });
      expect(result.success).toBe(false);
      expect(result.log.match(/kamal rollback /g)).toHaveLength(1);
      expect(result.log).not.toContain('mv .kamal/order-api-verified.tmp');
      expect(result.log.endsWith('kamal registry logout --skip-local\n')).toBe(
        true,
      );
      expect(result.log).toContain('smoke\n');
    },
  );

  it.each(['rollback', 'recovery'])(
    'stops after %s failure without retry or promotion',
    (failure) => {
      const result = run({ failure });
      expect(result.success).toBe(false);
      expect(result.log.match(/kamal rollback /g)).toHaveLength(1);
      expect(result.log).not.toContain('mv .kamal/order-api-verified.tmp');
    },
  );

  it('fails bootstrap honestly when no known-good release exists', () => {
    const result = run({ failure: 'smoke', bootstrap: true });
    expect(result.success).toBe(false);
    expect(result.log).not.toContain('kamal rollback');
    expect(result.log).not.toContain('mv .kamal/order-api-verified.tmp');
  });
});
