import { Injectable } from "@nestjs/common";
import type { Order } from "@eventhub/contracts";

export type StoredOrder = Order & { ownerId: string };

@Injectable()
export class OrderRepository {
  private readonly orders = new Map<string, StoredOrder>();

  async save(order: StoredOrder): Promise<void> {
    this.orders.set(order.id, order);
  }

  async byId(id: string): Promise<StoredOrder | undefined> {
    return this.orders.get(id);
  }

  async isSeatHeld(eventId: string, seatId: string): Promise<boolean> {
    return [...this.orders.values()].some(
      (o) => o.eventId === eventId && o.status !== "cancelled" && o.seatIds.includes(seatId),
    );
  }
}
