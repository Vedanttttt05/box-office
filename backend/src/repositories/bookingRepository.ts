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
      // A first, early refusal. It also keeps a count too large for an Int column
      // (e.g. 3,000,000,000) away from the database, which would reject it with a 500.
      if (tickets > event.seatsAvailable) {
        throw new NotEnoughSeatsError();
      }
      // The seats read above may be stale by now: another booking can take them in between.
      // So the seats are re-checked by the database in the same statement that takes them.
      // A competing booking that already updated the row holds its lock; this one waits,
      // then sees the updated count and matches no row if the seats are gone.
      const { count } = await tx.event.updateMany({
        where: { id: eventId, seatsAvailable: { gte: tickets } },
        data: { seatsAvailable: { decrement: tickets } },
      });
      if (count === 0) {
        throw new NotEnoughSeatsError();
      }
      return tx.booking.create({
        data: { userId, eventId, tickets, totalPrice: event.price.mul(tickets) },
      });
    });
  },
};
