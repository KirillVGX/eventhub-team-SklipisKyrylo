import { Injectable } from "@nestjs/common";
import type { Event, EventPage, ListEventsQuery, SeatMap } from "@eventhub/contracts";
import { EventNotFound } from "../common/problem/domain-errors";
import { decodeCursor, encodeCursor } from "./cursor";
import { EventRepository } from "./event.repository";
import { SeatRepository } from "./seat.repository";

@Injectable()
export class CatalogService {
  constructor(
    private readonly repo: EventRepository,
    private readonly seats: SeatRepository,
  ) {}

  async list(query: ListEventsQuery): Promise<EventPage> {
    const after = query.cursor ? decodeCursor(query.cursor) : undefined;
    const rows = await this.repo.find({
      city: query.city,
      from: query.from,
      to: query.to,
      q: query.q,
      after,
      limit: query.limit,
    });
    const hasMore = rows.length > query.limit;
    const items = hasMore ? rows.slice(0, query.limit) : rows;
    const last = items.at(-1);
    return { items, nextCursor: hasMore && last ? encodeCursor(last) : null };
  }

  async getOne(eventId: string): Promise<Event> {
    const event = await this.repo.byId(eventId);
    if (!event) throw new EventNotFound(eventId);
    return event;
  }

  async seatMap(eventId: string): Promise<SeatMap> {
    await this.getOne(eventId); // порожня карта — нормально, відсутня подія — ні
    const rows = await this.seats.list(eventId, new Date());
    return {
      eventId,
      seats: rows.map((s) => ({
        id: s.id,
        rowLabel: s.rowLabel,
        number: s.number,
        price: { amount: s.priceCents, currency: "UAH" as const },
        available: s.available,
      })),
    };
  }

  async isCancelled(eventId: string): Promise<boolean> {
    return this.repo.isCancelled(eventId);
  }
}
