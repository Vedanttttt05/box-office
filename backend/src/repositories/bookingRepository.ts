import { prisma } from "../lib/prisma";
import type { Booking } from "../generated/prisma/client";
import { EventAlreadyStartedError, NotEnoughSeatsError } from "../errors/bookingErrors";
import { EventNotFoundError } from "../errors/eventErrors";

/** Persistence access for bookings. The only booking module that talks to Prisma. */
export const bookingRepository = {
  /**
   * Books tickets for a user in one transaction: takes the seats from the
   * event and stores the booking with the total fixed at the current price.
   * @param now The moment of booking; an event starting at or before it has started.
   * @throws EventNotFoundError when no event has that id.
   * @throws EventAlreadyStartedError when the event started at or before `now`.
   * @throws NotEnoughSeatsError when the event has fewer seats left than tickets.
   */
  create(userId: string, eventId: string, tickets: number, now: Date): Promise<Booking> {
    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new EventNotFoundError();
      }
      if (event.startsAt <= now) {
        throw new EventAlreadyStartedError();
      }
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
