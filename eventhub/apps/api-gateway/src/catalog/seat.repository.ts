import { Injectable } from "@nestjs/common";
import { availableSeatWhere } from "../common/seats/seat-availability";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class SeatRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(eventId: string, now: Date) {
    const [seats, free] = await Promise.all([
      this.prisma.seat.findMany({
        where: { eventId },
        orderBy: [{ rowLabel: "asc" }, { number: "asc" }],
        select: { id: true, rowLabel: true, number: true, priceCents: true },
      }),
      // одне визначення вільного місця на весь застосунок
      this.prisma.seat.findMany({ where: { eventId, ...availableSeatWhere(now) }, select: { id: true } }),
    ]);
    const available = new Set(free.map((s) => s.id));
    return seats.map((s) => ({ ...s, available: available.has(s.id) }));
  }
}
