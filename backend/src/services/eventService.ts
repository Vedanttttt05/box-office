import type { Event } from "../generated/prisma/client";
import { eventRepository, type EventSearchFilters, type NewEvent } from "../repositories/eventRepository";
import { EventHasConfirmedBookingsError, EventNotFoundError } from "../errors/eventErrors";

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
  /** Events that have not started yet, earliest first. Past events are hidden. */
  async listUpcoming(): Promise<PublicEvent[]> {
    const events = await eventRepository.findUpcoming(new Date());
    return events.map(toPublicEvent);
  },

  /** Upcoming events matching every filter given, earliest first. */
  async search(filters: EventSearchFilters): Promise<PublicEvent[]> {
    const events = await eventRepository.search(new Date(), filters);
    return events.map(toPublicEvent);
  },

  async create(data: NewEvent): Promise<PublicEvent> {
    const event = await eventRepository.create(data);
    return toPublicEvent(event);
  },

  /** Changes only the fields given; the rest keep their current values. */
  async update(id: string, data: Partial<NewEvent>): Promise<PublicEvent> {
    const event = await eventRepository.update(id, data);
    return toPublicEvent(event);
  },

  /**
   * Deletes the event unless someone still holds a confirmed booking for it.
   * @throws EventNotFoundError when no event has that id.
   * @throws EventHasConfirmedBookingsError when a booking for it is still confirmed.
   */
  async delete(id: string): Promise<void> {
    if (await eventRepository.deleteIfNoConfirmedBookings(id)) {
      return;
    }
    if (!(await eventRepository.findById(id))) {
      throw new EventNotFoundError();
    }
    throw new EventHasConfirmedBookingsError();
  },

  /** Adds seats on top of those the event has left. */
  async addSeats(id: string, seats: number): Promise<PublicEvent> {
    const event = await eventRepository.addSeats(id, seats);
    return toPublicEvent(event);
  },
};
