import { Injectable } from "@nestjs/common";
import type { CreateOrderBody, Order } from "@eventhub/contracts";
import { CatalogService } from "../catalog/catalog.service";
import { EventCancelled, IdempotencyKeyReused, OrderNotFound } from "../common/problem/domain-errors";
import { env } from "../config/env";
import { OrderRow, OrdersRepository } from "./orders.repository";

const money = (amount: number) => ({ amount, currency: "UAH" as const });

const toOrder = (row: OrderRow): Order => ({
  id: row.id,
  eventId: row.eventId,
  eventTitle: row.event.title,
  status: row.status,
  total: money(row.totalCents),
  holdExpiresAt: row.holdExpiresAt.toISOString(),
  createdAt: row.createdAt.toISOString(),
  items: row.items.map((i) => ({
    seatId: i.seatId,
    rowLabel: i.seat.rowLabel,
    number: i.seat.number,
    price: money(i.priceCents),
  })),
});

@Injectable()
export class OrdersService {
  constructor(
    private readonly repo: OrdersRepository,
    private readonly catalog: CatalogService,
  ) {}

  async create(userId: string, body: CreateOrderBody, key: string | undefined) {
    // швидкий шлях для послідовного повтору — це економія, а не захист
    if (key) {
      const known = await this.repo.findByIdempotencyKey(userId, key);
      if (known) return { order: this.replay(known, body), replayed: true };
    }

    const event = await this.catalog.getOne(body.eventId);
    if (await this.catalog.isCancelled(event.id)) throw new EventCancelled(event.id);

    try {
      const row = await this.repo.createWithHold({
        userId,
        eventId: body.eventId,
        seatIds: body.seatIds,
        holdMinutes: env.ORDER_HOLD_MINUTES,
        idempotencyKey: key ?? null,
      });
      return { order: toOrder(row), replayed: false };
    } catch (err) {
      // Паралельний двійник із тим самим ключем може впасти не лише на P2002, а й на
      // «місце зайняте» (його щойно взяв перший запит), тому ключ перевіряється після будь-якої відмови.
      const row = key ? await this.repo.findByIdempotencyKey(userId, key) : null;
      if (row) return { order: this.replay(row, body), replayed: true };
      throw err;
    }
  }

  async list(userId: string): Promise<Order[]> {
    return (await this.repo.listOwn(userId)).map(toOrder);
  }

  async getOne(userId: string, orderId: string): Promise<Order> {
    const row = await this.repo.findOwn(orderId, userId);
    if (!row) throw new OrderNotFound(orderId); // чуже = неіснуюче
    return toOrder(row);
  }

  async cancel(userId: string, orderId: string): Promise<Order> {
    return toOrder(await this.repo.cancel(orderId, userId));
  }

  /** Той самий ключ з іншим тілом — 422. */
  private replay(row: OrderRow, body: CreateOrderBody): Order {
    const same =
      row.eventId === body.eventId &&
      row.items.map((i) => i.seatId).sort().join() === [...body.seatIds].sort().join();
    if (!same) throw new IdempotencyKeyReused();
    return toOrder(row);
  }
}
