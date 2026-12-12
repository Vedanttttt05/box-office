import { prisma } from "../lib/prisma";
import type { Booking } from "../generated/prisma/client";

/** Persistence access for bookings. The only booking module that talks to Prisma. */
export const bookingRepository = {
  /**
   * Books tickets for a user in one transaction: takes the seats from the
   * event and stores the booking with the total fixed at the current price.
   */
  create(userId: string, eventId: string, tickets: number): Promise<Booking> {
    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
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
