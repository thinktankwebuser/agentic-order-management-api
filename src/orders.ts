import { randomUUID } from 'node:crypto';
import type { CreateOrder, Order } from './schemas.js';

// Inputs are validated by the HTTP boundary before reaching this function.
export function createOrder(input: CreateOrder): Order {
  return {
    id: randomUUID(),
    items: structuredClone(input.items),
    status: 'PENDING',
    createdAt: new Date().toISOString(),
  };
}
