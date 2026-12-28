// Maintainer-controlled black-box contract; deliberately excluded from candidate Vitest tests.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

interface Order {
  id: string;
  items: { sku: string; quantity: number }[];
  status: string;
  createdAt: string;
}

const base = 'http://127.0.0.1:3107';

async function request(path: string, status: number, options?: RequestInit) {
  const response = await fetch(`${base}${path}`, {
    ...options,
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(response.status, status, `${options?.method ?? 'GET'} ${path}`);
  return (await response.json()) as unknown;
}

await test('cancellation HTTP contract', { timeout: 60_000 }, async (t) => {
  const candidate = process.env.CANDIDATE_DIR;
  assert.ok(candidate, 'Set CANDIDATE_DIR to the built candidate checkout');
  const server = spawn(
    process.execPath,
    [resolve(candidate, 'dist/server.js')],
    {
      cwd: candidate,
      // Do not pass the parent environment or credentials to the application.
      env: { HOST: '127.0.0.1', PORT: '3107', NODE_ENV: 'test' },
      stdio: ['ignore', 'inherit', 'inherit'],
    },
  );
  const exited = once(server, 'exit');
  t.after(async () => {
    if (server.exitCode === null) server.kill('SIGTERM');
    await Promise.race([exited, delay(2000)]);
    if (server.exitCode === null) server.kill('SIGKILL');
  });
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      await request('/health', 200);
      ready = true;
      break;
    } catch {
      if (server.exitCode !== null) break;
      await delay(100);
    }
  }
  assert.ok(ready, 'Candidate server must become healthy');

  const create = async (sku: string) =>
    (await request('/orders', 201, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ items: [{ sku, quantity: 2 }] }),
    })) as Order;
  const first = await create('CANCEL-ME');
  const second = await create('KEEP-PENDING');
  assert.equal(first.status, 'PENDING');
  assert.equal(second.status, 'PENDING');
  const cancelled = { ...first, status: 'CANCELLED' };
  const cancel = (id: string) =>
    request(`/orders/${id}/cancel`, 200, { method: 'POST' });

  await t.test(
    'cancels without changing order identity, items or timestamp',
    async () => {
      assert.deepEqual(await cancel(first.id.toUpperCase()), cancelled);
    },
  );
  await t.test(
    'persists cancellation across reads and ordered listing',
    async () => {
      assert.deepEqual(await request(`/orders/${first.id}`, 200), cancelled);
      assert.deepEqual(await request('/orders', 200), {
        orders: [cancelled, second],
      });
    },
  );
  await t.test(
    'repeated lowercase, uppercase and mixed-case cancellation is idempotent',
    async () => {
      const mixed = first.id.replace(/[a-f]/g, (letter, offset: number) =>
        offset % 2 ? letter.toUpperCase() : letter,
      );
      for (const id of [
        first.id.toLowerCase(),
        first.id.toUpperCase(),
        mixed,
      ]) {
        assert.deepEqual(await cancel(id), cancelled);
        assert.deepEqual(await request(`/orders/${id}`, 200), cancelled);
      }
    },
  );
  await t.test(
    'unknown UUIDs and malformed UUIDs retain error contracts',
    async () => {
      for (const [id, status] of [
        ['00000000-0000-4000-8000-000000000000', 404],
        ['not-a-uuid', 400],
      ] as const) {
        const error = (await request(`/orders/${id}/cancel`, status, {
          method: 'POST',
        })) as Record<string, unknown>;
        assert.equal(error.statusCode, status);
        assert.equal(error.error, status === 400 ? 'Bad Request' : 'Not Found');
        assert.equal(typeof error.message, 'string');
      }
    },
  );
  await t.test(
    'rejects non-empty bodies and query parameters without cancelling',
    async () => {
      await request(`/orders/${second.id}/cancel`, 400, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ reason: 'unsupported' }),
      });
      await request(`/orders/${second.id}/cancel?reason=unsupported`, 400, {
        method: 'POST',
      });
      assert.deepEqual(await request(`/orders/${second.id}`, 200), second);
    },
  );
  await t.test(
    'other orders are unaffected and new orders remain pending',
    async () => {
      assert.deepEqual(await request(`/orders/${second.id}`, 200), second);
      assert.equal((await create('NEW-ORDER')).status, 'PENDING');
    },
  );
  await t.test(
    'OpenAPI declares cancellation responses and both statuses',
    async () => {
      const spec = (await request('/openapi.json', 200)) as {
        paths: Record<
          string,
          { post?: { responses?: Record<string, unknown> } }
        >;
      };
      const endpoint = spec.paths['/orders/{id}/cancel']?.post;
      assert.ok(endpoint, 'Cancellation must be documented');
      for (const status of ['200', '400', '404']) {
        assert.ok(endpoint.responses?.[status], `Missing ${status} response`);
      }
      // Fastify may inline schemas or emit $refs. Check the returned contract document.
      assert.match(JSON.stringify(spec), /PENDING/);
      assert.match(JSON.stringify(spec), /CANCELLED/);
    },
  );
});
