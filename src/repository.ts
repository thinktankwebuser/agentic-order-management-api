import type { Order } from './schemas.js';

export interface OrderRepository {
  save(order: Order): Promise<void>;
  findById(id: string): Promise<Order | undefined>;
  findAll(): Promise<Order[]>;
}

export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<string, Order>();

  save(order: Order): Promise<void> {
    this.orders.set(order.id, structuredClone(order));
    return Promise.resolve();
  }

  findById(id: string): Promise<Order | undefined> {
    const order = this.orders.get(id);
    return Promise.resolve(order ? structuredClone(order) : undefined);
  }

  findAll(): Promise<Order[]> {
    return Promise.resolve(structuredClone([...this.orders.values()]));
  }
}
