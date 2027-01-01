import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { InMemoryOrderRepository } from '../src/repository.js';
import { errorSchema, type Order } from '../src/schemas.js';

describe('order status summary', () => {
  let app: FastifyInstance;
  let repository: InMemoryOrderRepository;

  beforeEach(async () => {
    repository = new InMemoryOrderRepository();
    app = await buildApp({ repository });
  });

  afterEach(async () => {
    await app.close();
  });

  it('counts current state without changing orders, including after repeated or rejected transitions', async () => {
    const readSummary = async () => {
      const response = await app.inject('/orders/summary');
      expect(response.statusCode).toBe(200);
      return response.json<{
        counts: { PENDING: number; SHIPPED: number; CANCELLED: number };
      }>();
    };
    expect(await readSummary()).toEqual({
      counts: { PENDING: 0, SHIPPED: 0, CANCELLED: 0 },
    });

    const orders: Order[] = [];
    for (const sku of ['ship', 'cancel', 'pending']) {
      const response = await app.inject({
        method: 'POST',
        url: '/orders',
        payload: { items: [{ sku, quantity: 1 }] },
      });
      expect(response.statusCode).toBe(201);
      orders.push(response.json<Order>());
    }
    expect(await readSummary()).toEqual({
      counts: { PENDING: 3, SHIPPED: 0, CANCELLED: 0 },
    });
    const ship = `/orders/${orders[0]!.id}/ship`;
    const cancel = `/orders/${orders[1]!.id}/cancel`;
    expect((await app.inject({ method: 'POST', url: ship })).statusCode).toBe(
      200,
    );
    expect(await readSummary()).toEqual({
      counts: { PENDING: 2, SHIPPED: 1, CANCELLED: 0 },
    });
    expect((await app.inject({ method: 'POST', url: cancel })).statusCode).toBe(
      200,
    );
    const expected = { counts: { PENDING: 1, SHIPPED: 1, CANCELLED: 1 } };
    const current = [
      { ...orders[0]!, status: 'SHIPPED' },
      { ...orders[1]!, status: 'CANCELLED' },
      orders[2],
    ];
    const summary = await readSummary();
    expect(summary).toEqual(expected);
    expect(Object.values(summary.counts).reduce((a, b) => a + b, 0)).toBe(
      current.length,
    );

    for (const url of [ship, cancel]) {
      expect((await app.inject({ method: 'POST', url })).statusCode).toBe(200);
      expect(await readSummary()).toEqual(expected);
    }
    for (const url of [
      `/orders/${orders[0]!.id}/cancel`,
      `/orders/${orders[1]!.id}/ship`,
    ]) {
      expect((await app.inject({ method: 'POST', url })).statusCode).toBe(409);
      expect(await readSummary()).toEqual(expected);
    }
    const save = vi.spyOn(repository, 'save');
    const shipById = vi.spyOn(repository, 'shipById');
    const cancelById = vi.spyOn(repository, 'cancelById');
    expect(await readSummary()).toEqual(expected);
    expect(await readSummary()).toEqual(expected);
    expect(save).not.toHaveBeenCalled();
    expect(shipById).not.toHaveBeenCalled();
    expect(cancelById).not.toHaveBeenCalled();
    expect((await app.inject('/orders')).json<unknown>()).toEqual({
      orders: current,
    });
    for (const order of current) {
      expect(
        (await app.inject(`/orders/${order!.id}`)).json<unknown>(),
      ).toEqual(order);
    }

    const other = await buildApp();
    try {
      expect((await other.inject('/orders/summary')).json<unknown>()).toEqual({
        counts: { PENDING: 0, SHIPPED: 0, CANCELLED: 0 },
      });
    } finally {
      await other.close();
    }
  });

  it.each([
    '/orders/summary?status=PENDING',
    '/orders/summary?unknown=',
    '/orders/summary?x=1&x=2',
    '/orders/summary?__proto__=value',
  ])('rejects query parameters: %s', async (url) => {
    const response = await app.inject(url);
    expect(response.statusCode).toBe(400);
    const body = response.json<{
      statusCode: number;
      error: string;
      message: string;
    }>();
    expect(Object.keys(body).sort()).toEqual([
      'error',
      'message',
      'statusCode',
    ]);
    expect(body.statusCode).toBe(400);
    expect(body.error).toBe('Bad Request');
    expect(typeof body.message).toBe('string');
  });

  it('resolves the static route while preserving UUID lookup errors', async () => {
    expect((await app.inject('/orders/summary')).statusCode).toBe(200);
    expect((await app.inject('/orders/not-a-uuid')).statusCode).toBe(400);
    expect((await app.inject(`/orders/${randomUUID()}`)).statusCode).toBe(404);
  });

  it('sanitizes repository failures', async () => {
    vi.spyOn(repository, 'findAll').mockRejectedValue(
      new Error('private storage details'),
    );
    const response = await app.inject('/orders/summary');
    expect(response.statusCode).toBe(500);
    expect(response.json<unknown>()).toEqual({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'An unexpected error occurred',
    });
  });

  it('documents the exact response and error schemas in OpenAPI', async () => {
    const document = (await app.inject('/openapi.json')).json<{
      paths: Record<
        string,
        {
          get: {
            responses: Record<
              string,
              { content: Record<string, { schema: unknown }> }
            >;
          };
        }
      >;
    }>();
    const responses = document.paths['/orders/summary']!.get.responses;
    expect(Object.keys(responses).sort()).toEqual(['200', '400', '500']);
    expect(responses['200']!.content['application/json']!.schema).toEqual({
      type: 'object',
      additionalProperties: false,
      required: ['counts'],
      properties: {
        counts: {
          type: 'object',
          additionalProperties: false,
          required: ['PENDING', 'SHIPPED', 'CANCELLED'],
          properties: {
            PENDING: { type: 'integer', minimum: 0 },
            SHIPPED: { type: 'integer', minimum: 0 },
            CANCELLED: { type: 'integer', minimum: 0 },
          },
        },
      },
    });
    for (const code of ['400', '500']) {
      expect(responses[code]!.content['application/json']!.schema).toEqual(
        errorSchema,
      );
    }
  });
});
