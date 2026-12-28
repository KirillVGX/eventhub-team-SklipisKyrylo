import { Injectable } from "@nestjs/common";
import type { Order, OrderCreateInput } from "@eventhub/contracts";
import { CatalogService } from "../catalog/catalog.service";
import {
  EventCancelled,
  OrderAlreadyCancelled,
  OrderNotFound,
} from "../common/problem/domain-errors";
import { OrderRepository, StoredOrder } from "./order.repository";

const toOrder = ({ userId: _userId, ...order }: StoredOrder): Order => order;

@Injectable()
export class OrdersService {
  constructor(
    private readonly orders: OrderRepository,
    private readonly catalog: CatalogService,
  ) {}

  async create(userId: string, input: OrderCreateInput): Promise<Order> {
    const event = await this.catalog.getOne(input.eventId);
    if (await this.catalog.isCancelled(event.id)) throw new EventCancelled(event.id);

    return toOrder(await this.orders.createHolding(userId, event.id, [...new Set(input.seatIds)]));
  }

  async getOne(userId: string, orderId: string): Promise<Order> {
    return toOrder(await this.findOwn(userId, orderId));
  }

  async cancel(userId: string, orderId: string): Promise<Order> {
    await this.findOwn(userId, orderId);
    const cancelled = await this.orders.cancel(orderId);
    if (!cancelled) throw new OrderAlreadyCancelled(orderId);
    return toOrder(cancelled);
  }

  /** Чуже замовлення невідрізнене від неіснуючого. */
  private async findOwn(userId: string, orderId: string): Promise<StoredOrder> {
    const order = await this.orders.byId(orderId);
    if (!order || order.userId !== userId) throw new OrderNotFound(orderId);
    return order;
  }
}
