import { prisma } from "../lib/prisma";
import type { Event, EventCategory } from "../generated/prisma/client";
import { EventCodeTakenError } from "../errors/eventErrors";
import { isUniqueViolation } from "../lib/prismaErrors";

/** Data needed to persist a new event. */
export interface NewEvent {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** ISO 8601 date-time. */
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

/** Persistence access for events. The only event module that talks to Prisma. */
export const eventRepository = {
  /** Events starting strictly after the given moment, earliest first. */
  findUpcoming(after: Date): Promise<Event[]> {
    return prisma.event.findMany({
      where: { startsAt: { gt: after } },
      orderBy: { startsAt: "asc" },
    });
  },

  /**
   * Relies on the database's unique index on code, so two simultaneous
   * creations with the same code cannot both succeed.
   * @throws EventCodeTakenError when the code is already in use.
   */
  async create(data: NewEvent): Promise<Event> {
    try {
      return await prisma.event.create({ data });
    } catch (err) {
      // code is the only unique column a caller supplies (id is generated).
      if (isUniqueViolation(err)) {
        throw new EventCodeTakenError();
      }
      throw err;
    }
  },
};
