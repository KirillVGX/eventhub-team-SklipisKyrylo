import { Injectable } from "@nestjs/common";
import type { Order, OrderCreateInput } from "@eventhub/contracts";
import { CatalogService } from "../catalog/catalog.service";
import {
  EventCancelled,
  OrderAlreadyCancelled,
  OrderNotFound,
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

    return toOrder(await this.orders.createHolding(ownerId, event.id, [...new Set(input.seatIds)]));
  }

  async getOne(ownerId: string, orderId: string): Promise<Order> {
    return toOrder(await this.findOwn(ownerId, orderId));
  }

  async cancel(ownerId: string, orderId: string): Promise<Order> {
    await this.findOwn(ownerId, orderId);
    const cancelled = await this.orders.cancel(orderId);
    if (!cancelled) throw new OrderAlreadyCancelled(orderId);
    return toOrder(cancelled);
  }

  /** Чуже замовлення невідрізнене від неіснуючого. */
  private async findOwn(ownerId: string, orderId: string): Promise<StoredOrder> {
    const order = await this.orders.byId(orderId);
    if (!order || order.ownerId !== ownerId) throw new OrderNotFound(orderId);
    return order;
  }
}
