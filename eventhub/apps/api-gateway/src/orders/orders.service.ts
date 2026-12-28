import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import type { Order, OrderCreateInput } from "@eventhub/contracts";
import { CatalogService } from "../catalog/catalog.service";
import {
  EventCancelled,
  OrderAlreadyCancelled,
  OrderNotFound,
  SeatAlreadyHeld,
} from "../common/problem/domain-errors";
import { OrderRepository, StoredOrder } from "./order.repository";

const toOrder = ({ ownerId: _ownerId, ...order }: StoredOrder): Order => order;

@Injectable()
export class OrdersService {
  constructor(
    private readonly orders: OrderRepository,
    private readonly catalog: CatalogService,
  ) {}

  async create(ownerId: string, input: OrderCreateInput): Promise<Order> {
    const event = await this.catalog.getOne(input.eventId);
    if (await this.catalog.isCancelled(event.id)) throw new EventCancelled(event.id);

    const seatIds = [...new Set(input.seatIds)];
    for (const seatId of seatIds) {
      if (await this.orders.isSeatHeld(event.id, seatId)) throw new SeatAlreadyHeld(seatId);
    }

    const order: StoredOrder = {
      id: randomUUID(),
      ownerId,
      eventId: event.id,
      seatIds,
      status: "pending",
      total: { amount: event.minPrice.amount * seatIds.length, currency: event.minPrice.currency },
      createdAt: new Date().toISOString(),
    };
    await this.orders.save(order);
    return toOrder(order);
  }

  async getOne(ownerId: string, orderId: string): Promise<Order> {
    return toOrder(await this.findOwn(ownerId, orderId));
  }

  async cancel(ownerId: string, orderId: string): Promise<Order> {
    const order = await this.findOwn(ownerId, orderId);
    if (order.status === "cancelled") throw new OrderAlreadyCancelled(orderId);
    const cancelled: StoredOrder = { ...order, status: "cancelled" };
    await this.orders.save(cancelled);
    return toOrder(cancelled);
  }

  /** Чуже замовлення невідрізнене від неіснуючого. */
  private async findOwn(ownerId: string, orderId: string): Promise<StoredOrder> {
    const order = await this.orders.byId(orderId);
    if (!order || order.ownerId !== ownerId) throw new OrderNotFound(orderId);
    return order;
  }
}
