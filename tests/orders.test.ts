import { describe, expect, it } from 'vitest';
import { createOrder } from '../src/orders.js';
import { InMemoryOrderRepository } from '../src/repository.js';

describe('order creation', () => {
  it('assigns a unique UUID, pending status, and current UTC timestamp', () => {
    const input = { items: [{ sku: 'SKU-1', quantity: 2 }] };
    const before = Date.now();
    const order = createOrder(input);
    expect(order.id).toMatch(/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/);
    expect(createOrder(input).id).not.toBe(order.id);
    expect(order.status).toBe('PENDING');
    expect(order.items).toEqual(input.items);
    expect(order.createdAt).toBe(new Date(order.createdAt).toISOString());
    expect(Date.parse(order.createdAt)).toBeGreaterThanOrEqual(before);
    expect(Date.parse(order.createdAt)).toBeLessThanOrEqual(Date.now());
    input.items[0]!.quantity = 99;
    expect(order.items[0]?.quantity).toBe(2);
  });
});

describe('in-memory repository', () => {
  it('returns undefined for an unknown ID', async () => {
    expect(
      await new InMemoryOrderRepository().findById('missing'),
    ).toBeUndefined();
  });

  it('saves and retrieves an order without exposing mutable storage', async () => {
    const repository = new InMemoryOrderRepository();
    const order = createOrder({ items: [{ sku: 'SKU-1', quantity: 2 }] });
    const snapshot = structuredClone(order);
    await repository.save(order);
    order.items[0]!.quantity = 99;
    const retrieved = await repository.findById(order.id);
    expect(retrieved).toEqual(snapshot);
    retrieved!.items[0]!.quantity = 50;
    expect(await repository.findById(order.id)).toEqual(snapshot);
  });

  it('isolates repository instances', async () => {
    const first = new InMemoryOrderRepository();
    const second = new InMemoryOrderRepository();
    const order = createOrder({ items: [{ sku: 'SKU-1', quantity: 1 }] });
    await first.save(order);
    expect(await second.findById(order.id)).toBeUndefined();
  });

  it('lists orders in insertion order without exposing mutable storage', async () => {
    const repository = new InMemoryOrderRepository();
    expect(await repository.findAll()).toEqual([]);

    const first = createOrder({ items: [{ sku: 'first', quantity: 1 }] });
    const second = createOrder({ items: [{ sku: 'second', quantity: 2 }] });
    await repository.save(first);
    await repository.save(second);

    const result = await repository.findAll();
    expect(result).toEqual([first, second]);
    result[0]!.createdAt = 'changed';
    result[0]!.items[0]!.quantity = 99;
    result[1]!.items.push({ sku: 'extra', quantity: 1 });
    result.reverse();
    result.pop();
    expect(await repository.findAll()).toEqual([first, second]);
    expect(await repository.findById(first.id)).toEqual(first);
    expect(await repository.findById(second.id)).toEqual(second);
  });

  it('returns an isolated mixed-status snapshot in insertion order', async () => {
    const repository = new InMemoryOrderRepository();
    const orders = ['first', 'second', 'third'].map((sku) =>
      createOrder({ items: [{ sku, quantity: 1 }] }),
    );
    for (const order of orders) await repository.save(order);
    await repository.shipById(orders[0]!.id);
    await repository.cancelById(orders[1]!.id);
    const expected = [
      { ...orders[0]!, status: 'SHIPPED' },
      { ...orders[1]!, status: 'CANCELLED' },
      orders[2],
    ];
    const snapshot = await repository.findAll();
    expect(snapshot).toEqual(expected);
    snapshot[0]!.status = 'PENDING';
    snapshot.reverse();
    expect(await repository.findAll()).toEqual(expected);
  });

  it('cancels an order by ID once and returns the cancelled order idempotently', async () => {
    const repository = new InMemoryOrderRepository();
    const order = createOrder({ items: [{ sku: 'SKU-1', quantity: 2 }] });
    await repository.save(order);

    const cancelled = { ...order, status: 'CANCELLED' as const };
    expect(await repository.cancelById(order.id.toUpperCase())).toEqual(
      cancelled,
    );
    expect(await repository.cancelById(order.id)).toEqual(cancelled);
    expect(await repository.findById(order.id)).toEqual(cancelled);
    expect(await repository.findById(order.id.toUpperCase())).toEqual(
      cancelled,
    );
    expect(await repository.findAll()).toEqual([cancelled]);
  });

  it('ships an order idempotently without changing its other fields or peers', async () => {
    const repository = new InMemoryOrderRepository();
    const order = createOrder({ items: [{ sku: 'SKU-1', quantity: 2 }] });
    const peer = createOrder({ items: [{ sku: 'SKU-2', quantity: 1 }] });
    await repository.save(order);
    await repository.save(peer);

    const shipped = { ...order, status: 'SHIPPED' as const };
    const result = await repository.shipById(order.id.toUpperCase());
    expect(result).toEqual(shipped);
    result!.items[0]!.quantity = 99;
    expect(await repository.shipById(order.id)).toEqual(shipped);
    expect(await repository.findById(order.id)).toEqual(shipped);
    expect(await repository.findAll()).toEqual([shipped, peer]);
  });

  it('does not transition a cancelled order when shipping is requested', async () => {
    const repository = new InMemoryOrderRepository();
    const order = createOrder({ items: [{ sku: 'SKU-1', quantity: 2 }] });
    await repository.save({ ...order, status: 'CANCELLED' });

    expect(await repository.shipById(order.id)).toEqual({
      ...order,
      status: 'CANCELLED',
    });
    expect(await repository.findById(order.id)).toEqual({
      ...order,
      status: 'CANCELLED',
    });
  });

  it('does not transition a shipped order when cancellation is requested', async () => {
    const repository = new InMemoryOrderRepository();
    const order = createOrder({ items: [{ sku: 'SKU-1', quantity: 2 }] });
    await repository.save({ ...order, status: 'SHIPPED' });

    expect(await repository.cancelById(order.id)).toEqual({
      ...order,
      status: 'SHIPPED',
    });
    expect(await repository.findById(order.id)).toEqual({
      ...order,
      status: 'SHIPPED',
    });
  });

  it('returns undefined when shipping an unknown ID', async () => {
    expect(
      await new InMemoryOrderRepository().shipById('missing'),
    ).toBeUndefined();
  });

  it('returns undefined when cancelling an unknown ID', async () => {
    expect(
      await new InMemoryOrderRepository().cancelById('missing'),
    ).toBeUndefined();
  });

  it('does not mutate an order returned from cancellation', async () => {
    const repository = new InMemoryOrderRepository();
    const order = createOrder({ items: [{ sku: 'SKU-1', quantity: 2 }] });
    await repository.save(order);

    const cancelled = await repository.cancelById(order.id);
    cancelled!.items[0]!.quantity = 99;
    expect(await repository.findById(order.id)).toEqual({
      ...order,
      status: 'CANCELLED',
    });
  });
});
