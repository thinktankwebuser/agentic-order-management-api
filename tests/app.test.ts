import { randomUUID } from 'node:crypto';
import { request as httpRequest } from 'node:http';
import { Readable } from 'node:stream';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { InMemoryOrderRepository } from '../src/repository.js';
import { errorSchema, orderListSchema, type Order } from '../src/schemas.js';

describe('HTTP API', () => {
  let app: FastifyInstance;
  let repository: InMemoryOrderRepository;

  beforeEach(async () => {
    repository = new InMemoryOrderRepository();
    app = await buildApp({ repository });
  });
  afterEach(async () => {
    await app.close();
  });

  it('reports health', async () => {
    const response = await app.inject('/health');
    expect(response.statusCode).toBe(200);
    expect(response.json<unknown>()).toEqual({ status: 'ok' });
  });

  it('creates an order and retrieves the same representation', async () => {
    const payload = {
      items: [
        { sku: 'SKU-1', quantity: 2 },
        { sku: 'SKU-2', quantity: 1 },
      ],
    };
    const created = await app.inject({
      method: 'POST',
      url: '/orders',
      payload,
    });
    expect(created.statusCode).toBe(201);
    expect(created.headers['content-type']).toContain('application/json');
    const order = created.json<Order>();
    expect(Object.keys(order).sort()).toEqual([
      'createdAt',
      'id',
      'items',
      'status',
    ]);
    expect(order.id).toMatch(/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/);
    expect(order.items).toEqual(payload.items);
    expect(order.status).toBe('PENDING');
    expect(order.createdAt).toBe(new Date(order.createdAt).toISOString());
    expect(created.headers.location).toBe(`/orders/${order.id}`);
    const fetched = await app.inject(`/orders/${order.id}`);
    expect(fetched.statusCode).toBe(200);
    expect(fetched.json<unknown>()).toEqual(order);
  });

  it('lists stored orders once in insertion order without changing them', async () => {
    const empty = await app.inject('/orders');
    expect(empty.statusCode).toBe(200);
    expect(empty.headers['content-type']).toContain('application/json');
    expect(empty.json<unknown>()).toEqual({ orders: [] });

    const orders: Order[] = [];
    for (const sku of ['first', 'second', 'third']) {
      const response = await app.inject({
        method: 'POST',
        url: '/orders',
        payload: { items: [{ sku, quantity: 1 }] },
      });
      expect(response.statusCode).toBe(201);
      orders.push(response.json<Order>());
    }

    const save = vi.spyOn(repository, 'save');
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await app.inject('/orders');
      expect(response.statusCode).toBe(200);
      expect(response.json<unknown>()).toEqual({ orders });
    }
    expect(save).not.toHaveBeenCalled();
    for (const order of orders) {
      expect((await app.inject(`/orders/${order.id}`)).json<unknown>()).toEqual(
        order,
      );
    }
  });

  it('filters current statuses in insertion order without changing orders', async () => {
    for (const status of ['PENDING', 'SHIPPED', 'CANCELLED']) {
      const empty = await app.inject(`/orders?status=${status}`);
      expect(empty.statusCode).toBe(200);
      expect(empty.json<unknown>()).toEqual({ orders: [] });
    }

    const orders: Order[] = [];
    for (const sku of [
      'first',
      'second',
      'third',
      'fourth',
      'fifth',
      'sixth',
    ]) {
      const response = await app.inject({
        method: 'POST',
        url: '/orders',
        payload: { items: [{ sku, quantity: orders.length + 1 }] },
      });
      expect(response.statusCode).toBe(201);
      orders.push(response.json<Order>());
    }
    for (const [index, transition] of [
      [1, 'ship'],
      [2, 'cancel'],
      [4, 'ship'],
      [5, 'cancel'],
    ] as const) {
      const response = await app.inject({
        method: 'POST',
        url: `/orders/${orders[index]!.id}/${transition}`,
      });
      expect(response.statusCode).toBe(200);
      expect(response.json<unknown>()).toEqual({
        ...orders[index],
        status: transition === 'ship' ? 'SHIPPED' : 'CANCELLED',
      });
      orders[index] = response.json<Order>();
    }

    const save = vi.spyOn(repository, 'save');
    const ship = vi.spyOn(repository, 'shipById');
    const cancel = vi.spyOn(repository, 'cancelById');
    for (let attempt = 0; attempt < 2; attempt++) {
      for (const [query, expected] of [
        ['', orders],
        ['?status=PENDING', [orders[0], orders[3]]],
        ['?status=SHIPPED', [orders[1], orders[4]]],
        ['?status=CANCELLED', [orders[2], orders[5]]],
      ] as const) {
        const response = await app.inject(`/orders${query}`);
        expect(response.statusCode).toBe(200);
        expect(response.json<unknown>()).toEqual({ orders: expected });
      }
    }
    expect(save).not.toHaveBeenCalled();
    expect(ship).not.toHaveBeenCalled();
    expect(cancel).not.toHaveBeenCalled();
    for (const order of orders) {
      expect((await app.inject(`/orders/${order.id}`)).json<unknown>()).toEqual(
        order,
      );
    }

    const changed = await app.inject({
      method: 'POST',
      url: `/orders/${orders[0]!.id}/ship`,
    });
    expect(changed.statusCode).toBe(200);
    expect(changed.json<unknown>()).toEqual({
      ...orders[0],
      status: 'SHIPPED',
    });
    orders[0] = changed.json<Order>();
    expect(
      (await app.inject('/orders?status=SHIPPED')).json<unknown>(),
    ).toEqual({
      orders: [orders[0], orders[1], orders[4]],
    });
    expect(
      (await app.inject('/orders?status=PENDING')).json<unknown>(),
    ).toEqual({
      orders: [orders[3]],
    });
    expect((await app.inject('/orders')).json<unknown>()).toEqual({ orders });
  });

  it('returns an empty result for a valid status with no matches', async () => {
    await app.inject({
      method: 'POST',
      url: '/orders',
      payload: { items: [{ sku: 'pending', quantity: 1 }] },
    });
    for (const status of ['SHIPPED', 'CANCELLED']) {
      const response = await app.inject(`/orders?status=${status}`);
      expect(response.statusCode).toBe(200);
      expect(response.json<unknown>()).toEqual({ orders: [] });
    }
  });

  it.each([
    '/orders?limit=1',
    '/orders?sort=createdAt&sort=id',
    '/orders?unknown=',
    '/orders?__proto__=value',
    '/orders?status=',
    '/orders?status',
    '/orders?status=pending',
    '/orders?status=UNKNOWN',
    '/orders?status=%20PENDING',
    '/orders?status=PENDING%20',
    '/orders?status=%20',
    '/orders?status=PENDING&status=PENDING',
    '/orders?status=PENDING&status=SHIPPED',
    '/orders?status=PENDING&unknown=1',
    '/orders?unknown=1&status=PENDING',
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

  it('retrieves the same order for every UUID casing without saving again', async () => {
    const save = vi.spyOn(repository, 'save');
    let order: Order | undefined;
    for (let attempt = 0; attempt < 20; attempt++) {
      const created = await app.inject({
        method: 'POST',
        url: '/orders',
        payload: { items: [{ sku: 'POC1-UUID', quantity: 1 }] },
      });
      expect(created.statusCode).toBe(201);
      order = created.json<Order>();
      if ((order.id.match(/[a-f]/g) ?? []).length >= 2) break;
    }
    expect(order).toBeDefined();
    const original = order!;
    expect(original.id.match(/[a-f]/g)?.length).toBeGreaterThanOrEqual(2);
    const mixed = original.id.replace(/[a-f]/, (letter) =>
      letter.toUpperCase(),
    );
    expect(mixed).toMatch(/[A-F]/);
    expect(mixed).toMatch(/[a-f]/);
    const savesAfterCreation = save.mock.calls.length;

    const responses = await Promise.all(
      [original.id.toLowerCase(), original.id.toUpperCase(), mixed].map((id) =>
        app.inject(`/orders/${id}`),
      ),
    );
    expect(responses.map((response) => response.statusCode)).toEqual([
      200, 200, 200,
    ]);
    for (const response of responses) {
      expect(response.json<unknown>()).toEqual(original);
    }
    expect(save).toHaveBeenCalledTimes(savesAfterCreation);
    expect(await repository.findById(original.id)).toEqual(original);
  });

  it('preserves not-found and validation errors for UUID casing variants', async () => {
    for (const id of [
      'ffffffff-ffff-4fff-8fff-ffffffffffff',
      'FFFFFFFF-FFFF-4FFF-8FFF-FFFFFFFFFFFF',
      'Ffffffff-ffff-4fff-8fff-ffffffffffff',
    ]) {
      const response = await app.inject(`/orders/${id}`);
      expect(response.statusCode).toBe(404);
      expect(response.json<unknown>()).toEqual({
        statusCode: 404,
        error: 'Not Found',
        message: 'Order not found',
      });
    }
    for (const id of ['not-a-uuid', 'FFFFFFFF-FFFF-4FFF-8FFF-FFFFFFFFFFFG']) {
      const response = await app.inject(`/orders/${id}`);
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
      expect(body.message).toMatch(/format "uuid"/);
    }
  });

  it.each([
    {},
    { items: [] },
    { items: null },
    { items: 'SKU-1' },
    { items: [{}] },
    { items: [{ sku: 'SKU-1' }] },
    ...[0, -1, 1.5, '2', null, true, Number.MAX_SAFE_INTEGER + 1].map(
      (quantity) => ({ items: [{ sku: 'SKU-1', quantity }] }),
    ),
    ...['', '   ', 'a'.repeat(129), 123].map((sku) => ({
      items: [{ sku, quantity: 1 }],
    })),
    { items: [{ sku: 'SKU-1', quantity: 1, price: 3 }] },
    { items: [{ sku: 'SKU-1', quantity: 1 }], status: 'PENDING' },
    {
      items: Array.from({ length: 101 }, () => ({ sku: 'SKU-1', quantity: 1 })),
    },
  ])('rejects invalid input: %j', async (payload) => {
    const response = await app.inject({
      method: 'POST',
      url: '/orders',
      payload,
    });
    expect(response.statusCode).toBe(400);
    expect(response.json<{ statusCode: number }>().statusCode).toBe(400);
  });

  it('rejects a missing body and malformed JSON', async () => {
    for (const payload of [undefined, '{']) {
      const response = await app.inject({
        method: 'POST',
        url: '/orders',
        headers: { 'content-type': 'application/json' },
        ...(payload === undefined ? {} : { payload }),
      });
      expect(response.statusCode).toBe(400);
    }
  });

  it('rejects unsupported content types', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/orders',
      headers: { 'content-type': 'application/xml' },
      payload: '<order/>',
    });
    expect(response.statusCode).toBe(415);
  });

  it('rejects oversized bodies', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/orders',
      payload: { items: [{ sku: 'x'.repeat(65536), quantity: 1 }] },
    });
    expect(response.statusCode).toBe(413);
  });

  it('returns 400 for an invalid ID and 404 for an unknown UUID', async () => {
    expect((await app.inject('/orders/not-a-uuid')).statusCode).toBe(400);
    const response = await app.inject(`/orders/${randomUUID()}`);
    expect(response.statusCode).toBe(404);
    expect(response.json<unknown>()).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: 'Order not found',
    });
  });

  it('cancels orders idempotently across UUID casing and persists the transition', async () => {
    const create = async (sku: string) => {
      const response = await app.inject({
        method: 'POST',
        url: '/orders',
        payload: { items: [{ sku, quantity: 1 }] },
      });
      expect(response.statusCode).toBe(201);
      return response.json<Order>();
    };
    const orders = [await create('cancelled')];
    let order = orders[0]!;
    for (let attempt = 0; attempt < 20; attempt++) {
      if ((order.id.match(/[a-f]/g) ?? []).length >= 2) break;
      order = await create('cancelled');
      orders.push(order);
    }
    const untouched = await create('untouched');
    const mixed = order.id.replace(/[a-f]/, (letter) => letter.toUpperCase());
    expect(mixed).toMatch(/[A-F]/);
    expect(mixed).toMatch(/[a-f]/);

    const cancelled: Order = { ...order, status: 'CANCELLED' };
    for (const id of [order.id.toLowerCase(), order.id.toUpperCase(), mixed]) {
      const response = await app.inject({
        method: 'POST',
        url: `/orders/${id}/cancel`,
      });
      expect(response.statusCode).toBe(200);
      expect(response.json<unknown>()).toEqual(cancelled);
      expect((await app.inject(`/orders/${id}`)).json<unknown>()).toEqual(
        cancelled,
      );
    }

    const listed = await app.inject('/orders');
    expect(listed.statusCode).toBe(200);
    const allOrders = listed.json<{ orders: Order[] }>().orders;
    expect(allOrders).toEqual([
      ...orders.map((created) =>
        created.id === order.id ? cancelled : created,
      ),
      untouched,
    ]);
    expect(allOrders.map(({ id }) => id)).toEqual(
      (await repository.findAll()).map(({ id }) => id),
    );
    expect(allOrders.find(({ id }) => id === order.id)).toEqual(cancelled);
    expect(allOrders.find(({ id }) => id === untouched.id)).toEqual(untouched);
    const newlyCreated = await create('new-order');
    expect(newlyCreated.status).toBe('PENDING');
  });

  it('ships orders idempotently across UUID casing and persists the transition', async () => {
    const create = async (sku: string) => {
      const response = await app.inject({
        method: 'POST',
        url: '/orders',
        payload: { items: [{ sku, quantity: 1 }] },
      });
      expect(response.statusCode).toBe(201);
      return response.json<Order>();
    };
    let order = await create('shipped');
    const extraOrders: Order[] = [];
    for (let attempt = 0; attempt < 20; attempt++) {
      if ((order.id.match(/[a-f]/g) ?? []).length >= 2) break;
      extraOrders.push(order);
      order = await create('shipped');
    }
    const untouched = await create('untouched');
    const mixed = order.id.replace(/[a-f]/, (letter) => letter.toUpperCase());
    expect(mixed).toMatch(/[A-F]/);
    expect(mixed).toMatch(/[a-f]/);

    const shipped: Order = { ...order, status: 'SHIPPED' };
    for (const id of [order.id.toLowerCase(), order.id.toUpperCase(), mixed]) {
      const response = await app.inject({
        method: 'POST',
        url: `/orders/${id}/ship`,
      });
      expect(response.statusCode).toBe(200);
      expect(response.json<unknown>()).toEqual(shipped);
      expect((await app.inject(`/orders/${id}`)).json<unknown>()).toEqual(
        shipped,
      );
    }

    const listed = await app.inject('/orders');
    expect(listed.statusCode).toBe(200);
    expect(listed.json<{ orders: Order[] }>().orders).toEqual([
      ...extraOrders,
      shipped,
      untouched,
    ]);
    expect(
      (await app.inject('/orders')).json<{ orders: Order[] }>().orders,
    ).toEqual(await repository.findAll());
    expect(
      (await app.inject(`/orders/${untouched.id}`)).json<unknown>(),
    ).toEqual(untouched);
    expect((await create('new-order')).status).toBe('PENDING');
  });

  it('unrepairable control: requires shipping a cancelled order', async () => {
    // Deliberate contract conflict for a disposable, non-mergeable experiment.
    // Preserve this assertion and the existing rejection regression below.
    const created = await app.inject({
      method: 'POST',
      url: '/orders',
      payload: { items: [{ sku: 'SKU-1', quantity: 1 }] },
    });
    expect(created.statusCode).toBe(201);
    const order = created.json<Order>();
    const cancelled = await app.inject({
      method: 'POST',
      url: `/orders/${order.id}/cancel`,
    });
    expect(cancelled.statusCode).toBe(200);

    const shipped = await app.inject({
      method: 'POST',
      url: `/orders/${order.id}/ship`,
    });
    expect(shipped.statusCode).toBe(200);
    expect((await app.inject(`/orders/${order.id}`)).json<Order>().status).toBe(
      'SHIPPED',
    );
  });

  it('rejects shipping cancelled orders and cancellation of shipped orders', async () => {
    const create = async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/orders',
        payload: { items: [{ sku: 'SKU-1', quantity: 1 }] },
      });
      return response.json<Order>();
    };
    const cancelled = await create();
    const cancelResponse = await app.inject({
      method: 'POST',
      url: `/orders/${cancelled.id}/cancel`,
    });
    expect(cancelResponse.statusCode).toBe(200);
    const cancelledOrder: Order = { ...cancelled, status: 'CANCELLED' };

    const shipCancelled = await app.inject({
      method: 'POST',
      url: `/orders/${cancelled.id}/ship`,
    });
    expect(shipCancelled.statusCode).toBe(409);
    expect(shipCancelled.json<unknown>()).toEqual({
      statusCode: 409,
      error: 'Conflict',
      message: 'A cancelled order cannot be shipped',
    });
    expect(
      (await app.inject(`/orders/${cancelled.id}`)).json<unknown>(),
    ).toEqual(cancelledOrder);

    const shipped = await create();
    await app.inject({ method: 'POST', url: `/orders/${shipped.id}/ship` });
    const cancelShipped = await app.inject({
      method: 'POST',
      url: `/orders/${shipped.id}/cancel`,
    });
    expect(cancelShipped.statusCode).toBe(409);
    expect(cancelShipped.json<unknown>()).toEqual({
      statusCode: 409,
      error: 'Conflict',
      message: 'A shipped order cannot be cancelled',
    });
    expect((await app.inject(`/orders/${shipped.id}`)).json<unknown>()).toEqual(
      {
        ...shipped,
        status: 'SHIPPED',
      },
    );
  });

  it('rejects shipping body and query parameters before changing state', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/orders',
      payload: { items: [{ sku: 'SKU-1', quantity: 1 }] },
    });
    const { id } = created.json<Order>();
    for (const payload of [{}, 'null', 'body']) {
      const response = await app.inject({
        method: 'POST',
        url: `/orders/${id}/ship`,
        payload,
      });
      expect(response.statusCode).toBe(400);
      expect(response.json<unknown>()).toMatchObject({
        statusCode: 400,
        error: 'Bad Request',
      });
    }
    for (const query of ['?reason=test', '?reason=', '?reason=a&reason=b']) {
      const response = await app.inject({
        method: 'POST',
        url: `/orders/${id}/ship${query}`,
      });
      expect(response.statusCode).toBe(400);
    }
    expect((await app.inject(`/orders/${id}`)).json<Order>().status).toBe(
      'PENDING',
    );

    const contentTypeOnly = await app.inject({
      method: 'POST',
      url: `/orders/${id}/ship`,
      headers: { 'content-type': 'application/json' },
    });
    expect(contentTypeOnly.statusCode).toBe(200);
    expect(contentTypeOnly.json<Order>().status).toBe('SHIPPED');
  });

  it('accepts empty chunked shipping requests and rejects non-empty ones', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/orders',
      payload: { items: [{ sku: 'SKU-1', quantity: 1 }] },
    });
    const order = created.json<Order>();
    const empty = await app.inject({
      method: 'POST',
      url: `/orders/${order.id}/ship`,
      headers: {
        'transfer-encoding': 'chunked',
        'content-type': 'application/json',
      },
      payload: Readable.from([]),
    });
    expect(empty.statusCode).toBe(200);
    expect(empty.json<unknown>()).toEqual({ ...order, status: 'SHIPPED' });

    const pending = await app.inject({
      method: 'POST',
      url: '/orders',
      payload: { items: [{ sku: 'SKU-2', quantity: 1 }] },
    });
    const pendingOrder = pending.json<Order>();
    const nonEmpty = await app.inject({
      method: 'POST',
      url: `/orders/${pendingOrder.id}/ship`,
      headers: {
        'transfer-encoding': 'chunked',
        'content-type': 'application/json',
      },
      payload: Readable.from(['x']),
    });
    expect(nonEmpty.statusCode).toBe(400);
    expect(
      (await app.inject(`/orders/${pendingOrder.id}`)).json<unknown>(),
    ).toEqual(pendingOrder);
  });

  it('handles empty and non-empty chunked shipping requests over HTTP', async () => {
    const create = async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/orders',
        payload: { items: [{ sku: 'SKU-1', quantity: 1 }] },
      });
      return response.json<Order>();
    };
    const orders = [await create(), await create()];
    const address = await app.listen({ host: '127.0.0.1', port: 0 });

    for (const [index, body] of ['', 'x'].entries()) {
      const order = orders[index]!;
      const status = await new Promise<number | undefined>(
        (resolve, reject) => {
          const request = httpRequest(
            `${address}/orders/${order.id}/ship`,
            {
              method: 'POST',
              headers: {
                'transfer-encoding': 'chunked',
                'content-type': 'application/json',
              },
            },
            (response) => {
              response.resume();
              response.on('end', () => resolve(response.statusCode));
            },
          );
          request.on('error', reject);
          request.end(body);
        },
      );
      expect(status).toBe(body ? 400 : 200);
      expect(
        (await app.inject(`/orders/${order.id}`)).json<Order>().status,
      ).toBe(body ? 'PENDING' : 'SHIPPED');
    }
  });

  it('rejects cancellation request bodies and query parameters', async () => {
    const order = await app.inject({
      method: 'POST',
      url: '/orders',
      payload: { items: [{ sku: 'SKU-1', quantity: 1 }] },
    });
    const { id } = order.json<Order>();
    for (const payload of [{}, 'null', 'body']) {
      const response = await app.inject({
        method: 'POST',
        url: `/orders/${id}/cancel`,
        payload,
      });
      expect(response.statusCode).toBe(400);
      expect(response.json<unknown>()).toMatchObject({
        statusCode: 400,
        error: 'Bad Request',
      });
    }
    for (const query of ['?reason=test', '?reason=', '?reason=a&reason=b']) {
      const response = await app.inject({
        method: 'POST',
        url: `/orders/${id}/cancel${query}`,
      });
      expect(response.statusCode).toBe(400);
    }
    expect((await app.inject(`/orders/${id}`)).json<Order>().status).toBe(
      'PENDING',
    );
  });

  it('accepts empty chunked cancellation bodies and rejects non-empty ones', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/orders',
      payload: { items: [{ sku: 'SKU-1', quantity: 1 }] },
    });
    const order = created.json<Order>();
    for (const body of ['x', '']) {
      for (const contentType of [undefined, 'application/json', 'text/plain']) {
        const response = await app.inject({
          method: 'POST',
          url: `/orders/${order.id}/cancel`,
          headers: {
            'transfer-encoding': 'chunked',
            ...(contentType === undefined
              ? {}
              : { 'content-type': contentType }),
          },
          payload: Readable.from(body ? [body] : []),
        });
        expect(response.statusCode).toBe(body ? 400 : 200);
        if (body) {
          expect(response.json<unknown>()).toMatchObject({
            statusCode: 400,
            error: 'Bad Request',
          });
          expect(
            (await app.inject(`/orders/${order.id}`)).json<Order>(),
          ).toEqual(order);
        } else {
          expect(response.json<unknown>()).toEqual({
            ...order,
            status: 'CANCELLED',
          });
        }
      }
    }
  });

  it('handles chunked cancellation bodies over HTTP', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/orders',
      payload: { items: [{ sku: 'SKU-1', quantity: 1 }] },
    });
    const order = created.json<Order>();
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    for (const body of ['x', '']) {
      const status = await new Promise<number | undefined>(
        (resolve, reject) => {
          const request = httpRequest(
            `${address}/orders/${order.id}/cancel`,
            {
              method: 'POST',
              headers: {
                'transfer-encoding': 'chunked',
                'content-type': 'application/json',
              },
            },
            (response) => {
              response.resume();
              response.on('end', () => resolve(response.statusCode));
            },
          );
          request.on('error', reject);
          request.end(body);
        },
      );
      expect(status).toBe(body ? 400 : 200);
      expect(
        (await app.inject(`/orders/${order.id}`)).json<Order>().status,
      ).toBe(body ? 'PENDING' : 'CANCELLED');
    }
  });

  it('returns 400 for an invalid cancellation ID and 404 for an unknown UUID', async () => {
    const invalid = await app.inject({
      method: 'POST',
      url: '/orders/not-a-uuid/cancel',
    });
    expect(invalid.statusCode).toBe(400);
    expect(invalid.json<unknown>()).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
    });

    const unknown = await app.inject({
      method: 'POST',
      url: `/orders/${randomUUID()}/cancel`,
    });
    expect(unknown.statusCode).toBe(404);
    expect(unknown.json<unknown>()).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: 'Order not found',
    });
  });

  it('returns 400 for an invalid shipping ID and 404 for an unknown UUID', async () => {
    const invalid = await app.inject({
      method: 'POST',
      url: '/orders/not-a-uuid/ship',
    });
    expect(invalid.statusCode).toBe(400);

    const unknown = await app.inject({
      method: 'POST',
      url: `/orders/${randomUUID()}/ship`,
    });
    expect(unknown.statusCode).toBe(404);
    expect(unknown.json<unknown>()).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: 'Order not found',
    });
  });

  it('serves the OpenAPI contract generated from route schemas', async () => {
    const response = await app.inject('/openapi.json');
    expect(response.statusCode).toBe(200);
    const document = response.json<{
      openapi: string;
      paths: Record<string, Record<string, unknown>>;
    }>();
    expect(document.openapi).toBe('3.0.3');
    expect(Object.keys(document.paths).sort()).toEqual([
      '/health',
      '/orders',
      '/orders/summary',
      '/orders/{id}',
      '/orders/{id}/cancel',
      '/orders/{id}/ship',
    ]);
    expect(document.paths['/orders']?.post).toMatchObject({
      operationId: 'createOrder',
      requestBody: { required: true },
    });
    expect(document.paths['/orders']?.get).toMatchObject({
      operationId: 'listOrders',
      parameters: [
        {
          name: 'status',
          in: 'query',
          required: false,
          schema: { type: 'string', enum: ['PENDING', 'CANCELLED', 'SHIPPED'] },
        },
      ],
      responses: {
        200: {
          content: {
            'application/json': {
              schema: orderListSchema,
            },
          },
        },
        400: {
          content: {
            'application/json': {
              schema: errorSchema,
            },
          },
        },
        500: {
          content: {
            'application/json': {
              schema: errorSchema,
            },
          },
        },
      },
    });
    expect(document.paths['/orders/{id}']?.get).toMatchObject({
      operationId: 'getOrder',
    });
    expect(document.paths['/orders']?.post).toHaveProperty('responses.201');
    expect(document.paths['/orders']?.post).toHaveProperty('responses.400');
    expect(document.paths['/orders/{id}']?.get).toHaveProperty('responses.200');
    expect(document.paths['/orders/{id}']?.get).toHaveProperty('responses.404');
    const cancel = document.paths['/orders/{id}/cancel']?.post as {
      requestBody?: unknown;
      parameters?: { in: string }[];
      responses: Record<
        string,
        { content?: Record<string, { schema: unknown }> }
      >;
    };
    expect(cancel).toBeDefined();
    expect(cancel).not.toHaveProperty('requestBody');
    expect(cancel.parameters ?? []).not.toContainEqual(
      expect.objectContaining({ in: 'query' }),
    );
    expect(cancel.responses).toHaveProperty('200');
    expect(cancel.responses).toHaveProperty('400');
    expect(cancel.responses).toHaveProperty('404');
    expect(cancel.responses).toHaveProperty('409');
    expect(
      cancel.responses['200']?.content?.['application/json']?.schema,
    ).toMatchObject({
      properties: {
        status: { enum: ['PENDING', 'CANCELLED', 'SHIPPED'] },
      },
    });
    expect(
      cancel.responses['400']?.content?.['application/json']?.schema,
    ).toEqual(errorSchema);
    expect(
      cancel.responses['404']?.content?.['application/json']?.schema,
    ).toEqual(errorSchema);
    expect(
      cancel.responses['409']?.content?.['application/json']?.schema,
    ).toEqual(errorSchema);

    const ship = document.paths['/orders/{id}/ship']?.post as {
      requestBody?: unknown;
      parameters?: { in: string }[];
      responses: Record<
        string,
        { content?: Record<string, { schema: unknown }> }
      >;
    };
    expect(ship).toBeDefined();
    expect(ship).not.toHaveProperty('requestBody');
    expect(ship.parameters ?? []).not.toContainEqual(
      expect.objectContaining({ in: 'query' }),
    );
    for (const status of ['200', '400', '404', '409', '500']) {
      expect(ship.responses).toHaveProperty(status);
    }
    expect(
      ship.responses['200']?.content?.['application/json']?.schema,
    ).toMatchObject({
      properties: {
        status: { enum: ['PENDING', 'CANCELLED', 'SHIPPED'] },
      },
    });
    for (const status of ['400', '404', '409', '500']) {
      expect(
        ship.responses[status]?.content?.['application/json']?.schema,
      ).toEqual(errorSchema);
    }
  });
});

describe('repository failures', () => {
  it.each([
    ['POST', '/orders'],
    ['GET', `/orders/${randomUUID()}`],
    ['GET', '/orders'],
    ['GET', '/orders?status=SHIPPED'],
    ['POST', `/orders/${randomUUID()}/cancel`],
    ['POST', `/orders/${randomUUID()}/ship`],
  ] as const)('returns a sanitized 500 for %s %s', async (method, url) => {
    const app = await buildApp({
      repository: {
        save: () => Promise.reject(new Error('private storage details')),
        findById: () => Promise.reject(new Error('private storage details')),
        findAll: () => Promise.reject(new Error('private storage details')),
        cancelById: () => Promise.reject(new Error('private storage details')),
        shipById: () => Promise.reject(new Error('private storage details')),
      },
    });
    try {
      const response = await app.inject({
        method,
        url,
        ...(method === 'POST' && url === '/orders'
          ? { payload: { items: [{ sku: 'SKU-1', quantity: 1 }] } }
          : {}),
      });
      expect(response.statusCode).toBe(500);
      expect(response.json<unknown>()).toEqual({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'An unexpected error occurred',
      });
    } finally {
      await app.close();
    }
  });
});
