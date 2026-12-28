import { Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { eventIdParam, type Event } from "@eventhub/contracts";
import { InvalidCursor } from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";
import type { CursorPosition } from "./cursor";

export interface FindParams {
  city?: string;
  from?: string;
  to?: string;
  q?: string;
  after?: CursorPosition;
  limit: number;
}

type EventRow = Prisma.EventGetPayload<{ include: { venue: true } }>;

// Рядок таблиці — це не об'єкт домену: гроші, час і null перекладаються тут.
export function toEvent(row: EventRow): Event {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    startsAt: row.startsAt.toISOString(),
    venue: { id: row.venue.id, name: row.venue.name, city: row.venue.city },
    minPrice: { amount: row.minPriceCents, currency: row.currency.trim() as "UAH" },
    availableSeats: row.availableSeats,
  };
}

function afterCursor(after: CursorPosition): Prisma.EventWhereInput {
  // нечитабельний id інакше дійшов би до бази й перетворився на 500
  if (!eventIdParam.safeParse({ eventId: after.id }).success) throw new InvalidCursor(after.id);
  const startsAt = new Date(after.startsAt);
  return { OR: [{ startsAt: { gt: startsAt } }, { startsAt, id: { gt: after.id } }] };
}

@Injectable()
export class EventRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(params: FindParams): Promise<Event[]> {
    const startsAt: Prisma.DateTimeFilter = {};
    if (params.from) startsAt.gte = new Date(`${params.from}T00:00:00Z`);
    if (params.to) startsAt.lte = new Date(`${params.to}T23:59:59.999Z`);

    const rows = await this.prisma.event.findMany({
      relationLoadStrategy: "join",
      where: {
        ...(params.city ? { venue: { city: { equals: params.city, mode: "insensitive" } } } : {}),
        ...(params.q ? { title: { contains: params.q, mode: "insensitive" } } : {}),
        ...(params.from || params.to ? { startsAt } : {}),
        ...(params.after ? afterCursor(params.after) : {}),
      },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      take: params.limit + 1,
      include: { venue: true },
    });
    return rows.map(toEvent);
  }

  async byId(id: string): Promise<Event | undefined> {
    const row = await this.prisma.event.findUnique({
      relationLoadStrategy: "join",
      where: { id },
      include: { venue: true },
    });
    return row ? toEvent(row) : undefined;
  }

  async isCancelled(id: string): Promise<boolean> {
    const row = await this.prisma.event.findUnique({ where: { id }, select: { cancelledAt: true } });
    return row?.cancelledAt != null;
  }
}
