import { Injectable } from "@nestjs/common";
import type { Event } from "@eventhub/contracts";
import type { CursorPosition } from "./cursor";
import { CANCELLED_EVENT_IDS, EVENTS } from "./seed";

export interface FindParams {
  city?: string;
  from?: string;
  to?: string;
  q?: string;
  after?: CursorPosition;
  limit: number;
}

const byStartThenId = (a: Event, b: Event): number => {
  if (a.startsAt !== b.startsAt) return a.startsAt < b.startsAt ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
};

const lower = (s: string) => s.toLocaleLowerCase("uk");

@Injectable()
export class EventRepository {
  private readonly events: Event[] = [...EVENTS].sort(byStartThenId);

  async find(params: FindParams): Promise<Event[]> {
    let rows = this.events;
    if (params.city) {
      const needle = lower(params.city);
      rows = rows.filter((e) => lower(e.venue.city) === needle);
    }
    if (params.q) {
      const needle = lower(params.q);
      rows = rows.filter((e) => lower(e.title).includes(needle));
    }
    if (params.from) {
      const min = `${params.from}T00:00:00Z`;
      rows = rows.filter((e) => e.startsAt >= min);
    }
    if (params.to) {
      const max = `${params.to}T23:59:59Z`;
      rows = rows.filter((e) => e.startsAt <= max);
    }
    if (params.after) {
      const { startsAt, id } = params.after;
      rows = rows.filter((e) => e.startsAt > startsAt || (e.startsAt === startsAt && e.id > id));
    }
    // на один рядок більше, ніж просили, щоб дізнатися, чи є наступна сторінка
    return rows.slice(0, params.limit + 1);
  }

  async byId(id: string): Promise<Event | undefined> {
    return this.events.find((e) => e.id === id);
  }

  async isCancelled(id: string): Promise<boolean> {
    return CANCELLED_EVENT_IDS.has(id);
  }
}
