import { prisma } from "../lib/prisma";
import type { Booking } from "../generated/prisma/client";
import { NotEnoughSeatsError } from "../errors/bookingErrors";

/** Persistence access for bookings. The only booking module that talks to Prisma. */
export const bookingRepository = {
  /**
   * Books tickets for a user in one transaction: takes the seats from the
   * event and stores the booking with the total fixed at the current price.
   * @throws NotEnoughSeatsError when the event has fewer seats left than tickets.
   */
  create(userId: string, eventId: string, tickets: number): Promise<Booking> {
    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      // Checked before any write, so a count too large for an Int column never reaches the database.
      if (tickets > event.seatsAvailable) {
        throw new NotEnoughSeatsError();
      }
      await tx.event.update({
        where: { id: eventId },
        data: { seatsAvailable: { decrement: tickets } },
      });
      return tx.booking.create({
        data: { userId, eventId, tickets, totalPrice: event.price.mul(tickets) },
      });
    });
  },
};
