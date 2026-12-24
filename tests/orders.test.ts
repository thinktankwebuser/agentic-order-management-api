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
});
