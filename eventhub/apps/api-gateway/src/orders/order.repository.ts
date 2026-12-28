import { Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import type { Order } from "@eventhub/contracts";
import { SeatAlreadyHeld, SeatNotFound } from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";

export type StoredOrder = Order & { ownerId: string };

type OrderRow = Prisma.OrderGetPayload<{ include: { seats: true } }>;

function toStored(row: OrderRow): StoredOrder {
  return {
    id: row.id,
    ownerId: row.ownerId,
    eventId: row.eventId,
    seatIds: row.seats.map((s) => s.seatId),
    status: row.status.toLowerCase() as Order["status"],
    total: { amount: row.seats.reduce((sum, s) => sum + s.priceCents, 0), currency: "UAH" },
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class OrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Утримує місця та створює замовлення в одній транзакції. */
  async createHolding(ownerId: string, eventId: string, seatIds: string[]): Promise<StoredOrder> {
    return this.prisma.$transaction(async (tx) => {
      const seats = await tx.seat.findMany({ where: { id: { in: seatIds }, eventId } });
      const missing = seatIds.find((id) => !seats.some((s) => s.id === id));
      if (missing) throw new SeatNotFound(missing);

      // оновлюються лише вільні місця: паралельний запит не візьме їх удруге
      const held = await tx.seat.updateMany({
        where: { id: { in: seatIds }, status: "FREE" },
        data: { status: "HELD" },
      });
      if (held.count !== seatIds.length) {
        throw new SeatAlreadyHeld((seats.find((s) => s.status !== "FREE") ?? seats[0]!).id);
      }

      await tx.event.update({
        where: { id: eventId },
        data: { availableSeats: { decrement: held.count } },
      });
      const order = await tx.order.create({
        data: {
          ownerId,
          eventId,
          seats: { create: seats.map((s) => ({ seatId: s.id, priceCents: s.priceCents })) },
        },
        include: { seats: true },
      });
      return toStored(order);
    });
  }

  async byId(id: string): Promise<StoredOrder | undefined> {
    const row = await this.prisma.order.findUnique({ where: { id }, include: { seats: true } });
    return row ? toStored(row) : undefined;
  }

  /** Повертає undefined, якщо замовлення вже скасовано. */
  async cancel(id: string): Promise<StoredOrder | undefined> {
    return this.prisma.$transaction(async (tx) => {
      const changed = await tx.order.updateMany({
        where: { id, status: { not: "CANCELLED" } },
        data: { status: "CANCELLED" },
      });
      if (changed.count === 0) return undefined;
      const order = await tx.order.findUniqueOrThrow({ where: { id }, include: { seats: true } });
      await tx.seat.updateMany({
        where: { id: { in: order.seats.map((s) => s.seatId) } },
        data: { status: "FREE" },
      });
      await tx.event.update({
        where: { id: order.eventId },
        data: { availableSeats: { increment: order.seats.length } },
      });
      return toStored(order);
    });
  }
}
