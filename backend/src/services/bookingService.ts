import type { Booking, Event } from "../generated/prisma/client";
import {
  BookingAlreadyCancelledError,
  BookingNotFoundError,
  EventAlreadyStartedError,
  NotEnoughSeatsError,
} from "../errors/bookingErrors";
import { EventNotFoundError } from "../errors/eventErrors";
import { bookingRepository, type BookingWithEvent } from "../repositories/bookingRepository";
import { eventRepository } from "../repositories/eventRepository";

/** The booking as the API exposes it: total price as a plain number. */
export interface PublicBooking {
  id: string;
  eventId: string;
  userId: string;
  tickets: number;
  totalPrice: number;
  status: Booking["status"];
  bookedAt: Date;
}

function toPublicBooking(booking: Booking): PublicBooking {
  return {
    id: booking.id,
    eventId: booking.eventId,
    userId: booking.userId,
    tickets: booking.tickets,
    totalPrice: booking.totalPrice.toNumber(),
    status: booking.status,
    bookedAt: booking.bookedAt,
  };
}

/**
 * One entry of a user's own booking list. The price shown is the total paid
 * when booking; the event's current price is left out, as it may have changed since.
 */
export interface MyBooking {
  id: string;
  tickets: number;
  totalPrice: number;
  status: Booking["status"];
  bookedAt: Date;
  event: {
    id: string;
    code: string;
    name: string;
    venue: string;
    category: Event["category"];
    startsAt: Date;
  };
}

function toMyBooking({ event, ...booking }: BookingWithEvent): MyBooking {
  return {
    id: booking.id,
    tickets: booking.tickets,
    totalPrice: booking.totalPrice.toNumber(),
    status: booking.status,
    bookedAt: booking.bookedAt,
    event: {
      id: event.id,
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt,
    },
  };
}

/** Business rules for booking tickets. */
export const bookingService = {
  /** The user's own bookings, most recently booked first. */
  async listMine(userId: string): Promise<MyBooking[]> {
    const bookings = await bookingRepository.findByUser(userId);
    return bookings.map(toMyBooking);
  },

  /**
   * Books tickets on an event that has not started yet, with the total fixed
   * at the event's current price times the tickets; later price changes leave it as is.
   * @throws EventNotFoundError when no event has that id.
   * @throws EventAlreadyStartedError when the event's start time is now or past.
   * @throws NotEnoughSeatsError when the event has fewer seats left than tickets.
   */
  async book(userId: string, eventId: string, tickets: number): Promise<PublicBooking> {
    const event = await eventRepository.findById(eventId);
    if (!event) {
      throw new EventNotFoundError();
    }
    if (event.startsAt <= new Date()) {
      throw new EventAlreadyStartedError();
    }
    // An early refusal from the count just read. It also keeps a count too large for
    // an Int column (e.g. 3,000,000,000) away from the database, which would answer 500.
    if (tickets > event.seatsAvailable) {
      throw new NotEnoughSeatsError();
    }

    const totalPrice = event.price.mul(tickets);
    // The count above may be stale by now; the repository re-checks it as it takes the seats.
    const booking = await bookingRepository.createIfSeatsLeft({ userId, eventId, tickets, totalPrice });
    if (!booking) {
      throw new NotEnoughSeatsError();
    }
    return toPublicBooking(booking);
  },

  /**
   * Cancels one of the user's own bookings while its event has not started;
   * its seats go back to the event.
   * @throws BookingNotFoundError when no booking has that id, or it is another user's:
   *   both are reported alike so other users' booking ids are never confirmed.
   * @throws BookingAlreadyCancelledError when the booking was cancelled before.
   * @throws EventAlreadyStartedError when the event's start time is now or past.
   */
  async cancel(userId: string, bookingId: string): Promise<PublicBooking> {
    const existing = await bookingRepository.findById(bookingId);
    if (!existing || existing.userId !== userId) {
      throw new BookingNotFoundError();
    }
    if (existing.status === "CANCELLED") {
      throw new BookingAlreadyCancelledError();
    }
    if (existing.event.startsAt <= new Date()) {
      throw new EventAlreadyStartedError();
    }
    // The status above may be stale by now; the repository re-checks it as it cancels.
    const booking = await bookingRepository.cancelIfConfirmed(bookingId);
    if (!booking) {
      throw new BookingAlreadyCancelledError();
    }
    return toPublicBooking(booking);
  },
};
