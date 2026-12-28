import { Injectable } from "@nestjs/common";
import { OrderStatus, Prisma, SeatStatus } from "@prisma/client";
import {
  EventNotFound,
  OrderNotFound,
  OrderStateConflict,
  SeatsUnavailable,
  TicketLimitExceeded,
} from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";

export const MAX_TICKETS_PER_EVENT = 4;

export const ORDER_INCLUDE = {
  event: { select: { title: true } },
  items: {
    include: { seat: { select: { rowLabel: true, number: true } } },
    orderBy: { seatId: "asc" },
  },
} satisfies Prisma.OrderInclude;

export type OrderRow = Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>;
type Tx = Prisma.TransactionClient;

export interface CreateOrderInput {
  userId: string;
  eventId: string;
  seatIds: string[];
  holdMinutes: number;
  idempotencyKey: string | null;
}

@Injectable()
export class OrdersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createWithHold(input: CreateOrderInput): Promise<OrderRow> {
    // однаковий порядок блокувань у всіх запитів не дає їм зійтися в deadlock
    const seatIds = [...input.seatIds].sort();

    // Прострочені резерви цієї події закриваються окремими транзакціями ДО резерву:
    // інакше транзакція блокувала б рядок події раніше за місця і могла б зійтися в deadlock.
    await this.sweepExpired(100, input.eventId);

    return this.prisma.$transaction(
      async (tx) => {
        const now = new Date();
        const event = await tx.event.findUnique({ where: { id: input.eventId }, select: { id: true } });
        if (!event) throw new EventNotFound(input.eventId);

        // Ліміт охоплює кілька рядків, тому в один WHERE не вміститься: блокуємо рядок покупця,
        // щоб його паралельні замовлення йшли по черзі.
        await tx.$queryRaw`SELECT 1 FROM "User" WHERE "id" = ${input.userId}::uuid FOR UPDATE`;
        const owned = await tx.orderItem.count({
          where: { releasedAt: null, order: { userId: input.userId, eventId: input.eventId } },
        });
        if (owned + seatIds.length > MAX_TICKETS_PER_EVENT) throw new TicketLimitExceeded(MAX_TICKETS_PER_EVENT);

        const until = new Date(now.getTime() + input.holdMinutes * 60_000);

        // Крок 1. Перевірка й дія — один атомарний UPDATE.
        const held = await tx.seat.updateMany({
          where: { id: { in: seatIds }, eventId: input.eventId, status: SeatStatus.FREE },
          data: { status: SeatStatus.HELD, holdExpiresAt: until },
        });
        // Крок 2. updateMany не кидає винятку, коли змінив менше рядків.
        if (held.count !== seatIds.length) {
          throw new SeatsUnavailable(await this.whichAreTaken(tx, seatIds, input.eventId, until));
        }

        // Крок 3. Ціни — з бази, а не від клієнта.
        const seats = await tx.seat.findMany({
          where: { id: { in: seatIds } },
          select: { id: true, priceCents: true },
        });

        // Крок 4. Лічильник — у тій самій транзакції.
        await tx.event.update({
          where: { id: input.eventId },
          data: { availableSeats: { decrement: seatIds.length } },
        });

        // Крок 5. Замовлення разом із позиціями.
        return tx.order.create({
          data: {
            userId: input.userId,
            eventId: input.eventId,
            totalCents: seats.reduce((sum, s) => sum + s.priceCents, 0),
            holdExpiresAt: until,
            idempotencyKey: input.idempotencyKey,
            items: { create: seats.map((s) => ({ seatId: s.id, priceCents: s.priceCents })) },
          },
          include: ORDER_INCLUDE,
        });
      },
      { timeout: 10_000, maxWait: 5_000 },
    );
  }

  findByIdempotencyKey(userId: string, key: string): Promise<OrderRow | null> {
    return this.prisma.order.findFirst({ where: { userId, idempotencyKey: key }, include: ORDER_INCLUDE });
  }

  findOwn(orderId: string, userId: string): Promise<OrderRow | null> {
    return this.prisma.order.findFirst({ where: { id: orderId, userId }, include: ORDER_INCLUDE });
  }

  listOwn(userId: string): Promise<OrderRow[]> {
    return this.prisma.order.findMany({ where: { userId }, include: ORDER_INCLUDE, orderBy: { createdAt: "desc" } });
  }

  async cancel(orderId: string, userId: string): Promise<OrderRow> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, userId }, // умова власника у WHERE
        select: { eventId: true, status: true, items: { select: { seatId: true } } },
      });
      if (!order) throw new OrderNotFound(orderId);

      const moved = await tx.order.updateMany({
        where: { id: orderId, status: OrderStatus.PENDING }, // умова стану у WHERE
        data: { status: OrderStatus.CANCELLED },
      });
      if (moved.count === 0) {
        const fresh = await tx.order.findUnique({ where: { id: orderId }, select: { status: true } });
        throw new OrderStateConflict(fresh?.status ?? order.status);
      }

      await this.releaseSeats(tx, orderId, order.eventId, order.items.map((i) => i.seatId));
      return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: ORDER_INCLUDE });
    });
  }

  /** Кожне замовлення — своя коротка транзакція: один запит не блокує сотні рядків. */
  async sweepExpired(batch: number, eventId?: string): Promise<number> {
    const stale = await this.prisma.order.findMany({
      where: { status: OrderStatus.PENDING, holdExpiresAt: { lt: new Date() }, ...(eventId ? { eventId } : {}) },
      take: batch,
      orderBy: { holdExpiresAt: "asc" },
      select: { id: true, eventId: true, items: { select: { seatId: true } } },
    });

    let expired = 0;
    for (const order of stale) {
      await this.prisma.$transaction(async (tx) => {
        const moved = await tx.order.updateMany({
          where: { id: order.id, status: OrderStatus.PENDING },
          data: { status: OrderStatus.EXPIRED },
        });
        if (moved.count === 0) return; // уже скасував користувач або прибрав інший екземпляр
        await this.releaseSeats(tx, order.id, order.eventId, order.items.map((i) => i.seatId));
        expired += 1;
      });
    }
    return expired;
  }

  private async releaseSeats(tx: Tx, orderId: string, eventId: string, seatIds: string[]): Promise<void> {
    // позиції лишаються в історії, але більше не тримають місце (частковий унікальний індекс)
    await tx.orderItem.updateMany({ where: { orderId, releasedAt: null }, data: { releasedAt: new Date() } });

    const released = await tx.seat.updateMany({
      where: { id: { in: [...seatIds].sort() }, status: SeatStatus.HELD },
      data: { status: SeatStatus.FREE, holdExpiresAt: null },
    });
    // released.count, а не seatIds.length: подвійного повернення не буде
    if (released.count > 0) {
      await tx.event.update({ where: { id: eventId }, data: { availableSeats: { increment: released.count } } });
    }
  }

  /** Які з місць зайняв не цей запит (щойно зарезервовані нами мають саме наш holdExpiresAt і відкотяться). */
  private async whichAreTaken(tx: Tx, seatIds: string[], eventId: string, until: Date): Promise<string[]> {
    const mine = await tx.seat.findMany({
      where: { id: { in: seatIds }, eventId, status: SeatStatus.HELD, holdExpiresAt: until },
      select: { id: true },
    });
    const ours = new Set(mine.map((s) => s.id));
    return seatIds.filter((id) => !ours.has(id));
  }
}
