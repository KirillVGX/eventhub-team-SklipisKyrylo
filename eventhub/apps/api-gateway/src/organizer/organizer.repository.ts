import { Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { toEvent } from "../catalog/event.repository";
import { PrismaService } from "../prisma/prisma.service";

/** undefined — без обмеження (адміністратор). */
export type OwnerScope = { organizerId: string } | undefined;

@Injectable()
export class OrganizerRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(scope: OwnerScope) {
    const rows = await this.prisma.event.findMany({
      where: scope,
      include: { venue: true },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    });
    return rows.map(toEvent);
  }

  // Власник — у самому WHERE: чужа подія для запиту просто не існує.
  async byId(eventId: string, scope: OwnerScope) {
    const row = await this.prisma.event.findFirst({ where: { id: eventId, ...scope }, include: { venue: true } });
    return row ? toEvent(row) : undefined;
  }

  async update(eventId: string, scope: OwnerScope, data: Prisma.EventUpdateManyMutationInput): Promise<number> {
    const { count } = await this.prisma.event.updateMany({ where: { id: eventId, ...scope }, data });
    return count;
  }

  async venueExists(id: string): Promise<boolean> {
    return (await this.prisma.venue.count({ where: { id } })) > 0;
  }

  async create(data: Prisma.EventUncheckedCreateInput) {
    return toEvent(await this.prisma.event.create({ data, include: { venue: true } }));
  }
}
