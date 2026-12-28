import { Injectable } from "@nestjs/common";
import { Role } from "@prisma/client";
import type { CreateEventBody, UpdateEventBody } from "@eventhub/contracts";
import type { AuthUser } from "../auth/jwt-auth.guard";
import { EventNotFound, VenueNotFound } from "../common/problem/domain-errors";
import { OrganizerRepository, OwnerScope } from "./organizer.repository";

// хто що бачить — в одному місці
function scopeFor(user: AuthUser): OwnerScope {
  return user.role === Role.ADMIN ? undefined : { organizerId: user.id };
}

@Injectable()
export class OrganizerService {
  constructor(private readonly repo: OrganizerRepository) {}

  async list(user: AuthUser) {
    return { items: await this.repo.list(scopeFor(user)) };
  }

  async getOne(user: AuthUser, eventId: string) {
    const event = await this.repo.byId(eventId, scopeFor(user));
    if (!event) throw new EventNotFound(eventId);
    return event;
  }

  async create(user: AuthUser, body: CreateEventBody) {
    if (!(await this.repo.venueExists(body.venueId))) throw new VenueNotFound(body.venueId);
    return this.repo.create({
      title: body.title,
      description: body.description,
      startsAt: new Date(body.startsAt),
      venueId: body.venueId,
      minPriceCents: body.minPriceCents,
      availableSeats: body.availableSeats,
      organizerId: user.id, // з токена, а не з тіла запиту
    });
  }

  async update(user: AuthUser, eventId: string, body: UpdateEventBody) {
    const { startsAt, ...rest } = body;
    const count = await this.repo.update(eventId, scopeFor(user), {
      ...rest,
      ...(startsAt ? { startsAt: new Date(startsAt) } : {}),
    });
    // чужа й неіснуюча подія невідрізнені
    if (count === 0) throw new EventNotFound(eventId);
    return this.getOne(user, eventId);
  }
}
