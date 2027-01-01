import type { Order } from './schemas.js';

export interface OrderRepository {
  save(order: Order): Promise<void>;
  findById(id: string): Promise<Order | undefined>;
  findAll(): Promise<Order[]>;
  cancelById(id: string): Promise<Order | undefined>;
  shipById(id: string): Promise<Order | undefined>;
}

export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<string, Order>();

  save(order: Order): Promise<void> {
    this.orders.set(order.id.toLowerCase(), structuredClone(order));
    return Promise.resolve();
  }

  findById(id: string): Promise<Order | undefined> {
    const order = this.orders.get(id.toLowerCase());
    return Promise.resolve(order ? structuredClone(order) : undefined);
  }

  findAll(): Promise<Order[]> {
    return Promise.resolve(structuredClone([...this.orders.values()]));
  }

  cancelById(id: string): Promise<Order | undefined> {
    const key = id.toLowerCase();
    const order = this.orders.get(key);
    if (!order) return Promise.resolve(undefined);

    const cancelled: Order =
      order.status === 'PENDING' ? { ...order, status: 'CANCELLED' } : order;
    this.orders.set(key, cancelled);
    return Promise.resolve(structuredClone(cancelled));
  }

  shipById(id: string): Promise<Order | undefined> {
    const key = id.toLowerCase();
    const order = this.orders.get(key);
    if (!order) return Promise.resolve(undefined);

    const shipped: Order =
      order.status === 'PENDING' ? { ...order, status: 'SHIPPED' } : order;
    this.orders.set(key, shipped);
    return Promise.resolve(structuredClone(shipped));
  }
}
