import type { Event } from "../generated/prisma/client";
import { eventRepository, type NewEvent } from "../repositories/eventRepository";

/** The event as the API exposes it: price as a plain number, no audit timestamps. */
export interface PublicEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Event["category"];
  startsAt: Date;
  price: number;
  seatsAvailable: number;
}

function toPublicEvent(event: Event): PublicEvent {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt,
    price: event.price.toNumber(),
    seatsAvailable: event.seatsAvailable,
  };
}

/** Business rules for managing events. */
export const eventService = {
  /** Events in the order they happen, earliest first. */
  async list(): Promise<PublicEvent[]> {
    const events = await eventRepository.findAll();
    return events.map(toPublicEvent);
  },

  async create(data: NewEvent): Promise<PublicEvent> {
    const event = await eventRepository.create(data);
    return toPublicEvent(event);
  },
};
