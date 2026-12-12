import type { Booking } from "../generated/prisma/client";
import { EventAlreadyStartedError, NotEnoughSeatsError } from "../errors/bookingErrors";
import { EventNotFoundError } from "../errors/eventErrors";
import { bookingRepository } from "../repositories/bookingRepository";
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

/** Business rules for booking tickets. */
export const bookingService = {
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
};
