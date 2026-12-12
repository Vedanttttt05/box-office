import { prisma } from "../lib/prisma";
import type { Event, EventCategory } from "../generated/prisma/client";
import { EventCodeTakenError, EventNotFoundError } from "../errors/eventErrors";
import { isRecordNotFound, isUniqueViolation } from "../lib/prismaErrors";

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

/** Optional search criteria; any left out do not narrow the result. */
export interface EventSearchFilters {
  /** Part of the name, any letter case. */
  name?: string;
  /** Part of the venue, any letter case. */
  venue?: string;
  category?: EventCategory;
  /** Earliest start time to include (inclusive). */
  from?: Date;
  /** Latest start time to include (inclusive). */
  to?: Date;
  /** Lowest price to include (inclusive). */
  minPrice?: number;
  /** Highest price to include (inclusive). */
  maxPrice?: number;
}

/** Case-insensitive "contains" condition, or no condition when there is no text. */
const containsText = (text: string | undefined) =>
  text === undefined ? undefined : { contains: text, mode: "insensitive" as const };

/** Persistence access for events. The only event module that talks to Prisma. */
export const eventRepository = {
  /** The event with that id, or null when there is none. */
  findById(id: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  },

  /** Events starting strictly after the given moment, earliest first. */
  findUpcoming(after: Date): Promise<Event[]> {
    return prisma.event.findMany({
      where: { startsAt: { gt: after } },
      orderBy: { startsAt: "asc" },
    });
  },

  /** Events starting strictly after the given moment that match every filter given, earliest first. */
  search(after: Date, filters: EventSearchFilters): Promise<Event[]> {
    return prisma.event.findMany({
      where: {
        startsAt: { gt: after, gte: filters.from, lte: filters.to },
        name: containsText(filters.name),
        venue: containsText(filters.venue),
        category: filters.category,
        price: { gte: filters.minPrice, lte: filters.maxPrice },
      },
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

  /**
   * Changes the given fields of the event with that id; the rest keep their values.
   * Keeping its own code is fine; taking another event's code is not.
   * @throws EventNotFoundError when no event has that id.
   * @throws EventCodeTakenError when another event already uses the code.
   */
  async update(id: string, data: Partial<NewEvent>): Promise<Event> {
    try {
      return await prisma.event.update({ where: { id }, data });
    } catch (err) {
      if (isRecordNotFound(err)) {
        throw new EventNotFoundError();
      }
      // code is the only unique column a caller supplies (id is never changed).
      if (isUniqueViolation(err)) {
        throw new EventCodeTakenError();
      }
      throw err;
    }
  },

  /**
   * Deletes the event with that id, but only while none of its bookings is
   * confirmed; the schema cascades the delete to its (cancelled) bookings.
   * The booking check and the delete are one statement.
   * @returns true when the event was deleted, false when it does not exist
   * or still has a confirmed booking (nothing is deleted).
   */
  async deleteIfNoConfirmedBookings(id: string): Promise<boolean> {
    const { count } = await prisma.event.deleteMany({
      where: { id, bookings: { none: { status: "CONFIRMED" } } },
    });
    return count > 0;
  },

  /**
   * Adds seats to the event in a single statement (seatsAvailable + seats),
   * so it cannot lose a booking or another addition made at the same moment.
   * @throws EventNotFoundError when no event has that id.
   */
  async addSeats(id: string, seats: number): Promise<Event> {
    try {
      return await prisma.event.update({ where: { id }, data: { seatsAvailable: { increment: seats } } });
    } catch (err) {
      if (isRecordNotFound(err)) {
        throw new EventNotFoundError();
      }
      throw err;
    }
  },
};
