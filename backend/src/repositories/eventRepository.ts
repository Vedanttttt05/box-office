import { prisma } from "../lib/prisma";
import type { Event, EventCategory } from "../generated/prisma/client";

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
  create(data: NewEvent): Promise<Event> {
    return prisma.event.create({ data });
  },
};
