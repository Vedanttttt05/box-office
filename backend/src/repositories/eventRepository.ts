import { prisma } from "../lib/prisma";
import { Prisma, type Event, type EventCategory } from "../generated/prisma/client";
import { EventCodeTakenError } from "../errors/eventErrors";

/** Prisma's error code for a unique constraint violation. */
const UNIQUE_VIOLATION = "P2002";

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
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === UNIQUE_VIOLATION) {
        throw new EventCodeTakenError();
      }
      throw err;
    }
  },
};
