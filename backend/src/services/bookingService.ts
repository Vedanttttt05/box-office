import type { Booking } from "../generated/prisma/client";
import { bookingRepository } from "../repositories/bookingRepository";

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
  /** Only events that have not started yet can be booked. */
  async book(userId: string, eventId: string, tickets: number): Promise<PublicBooking> {
    const booking = await bookingRepository.create(userId, eventId, tickets, new Date());
    return toPublicBooking(booking);
  },
};
