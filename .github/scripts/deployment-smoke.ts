// Trusted main HTTP assertions; no candidate imports, dependencies or credentials.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

interface Order {
  id: string;
  items: { sku: string; quantity: number }[];
  status: string;
  createdAt: string;
}

export async function smoke(base: string) {
  const request = async (
    path: string,
    status: number,
    options?: RequestInit,
  ) => {
    const response = await fetch(`${base}${path}`, {
      ...options,
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(
      response.status,
      status,
      `${options?.method ?? 'GET'} ${path}`,
    );
    return (await response.json()) as unknown;
  };
  assert.deepEqual(await request('/health', 200), { status: 'ok' });
  const order = (await request('/orders', 201, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      items: [{ sku: `SMOKE-${randomUUID()}`, quantity: 2 }],
    }),
  })) as Order;
  assert.equal(order.status, 'PENDING');
  assert.deepEqual(await request(`/orders/${order.id}`, 200), order);
  const cancelled = { ...order, status: 'CANCELLED' };
  assert.deepEqual(
    await request(`/orders/${order.id.toUpperCase()}/cancel`, 200, {
      method: 'POST',
    }),
    cancelled,
  );
  // POC 2's response-only cancellation defect passes health and candidate tests.
  assert.deepEqual(await request(`/orders/${order.id}`, 200), cancelled);
  const listing = (await request('/orders', 200)) as { orders: Order[] };
  assert.deepEqual(
    listing.orders.find(({ id }) => id === order.id),
    cancelled,
  );
  assert.deepEqual(
    await request(`/orders/${order.id}/cancel`, 200, { method: 'POST' }),
    cancelled,
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const base = process.env.SMOKE_URL;
  assert.ok(base, 'SMOKE_URL is required');
  await smoke(base);
  console.log(
    'HTTP smoke passed: health, create, read, persisted cancellation, listing',
  );
}
