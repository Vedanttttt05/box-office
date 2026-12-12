import { prisma } from "../lib/prisma";
import type { Booking, Event, Prisma } from "../generated/prisma/client";

/** Data needed to persist a new booking. */
export interface NewBooking {
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: Prisma.Decimal;
}

/** A stored booking together with the event it is for. */
export type BookingWithEvent = Booking & { event: Event };

/** Persistence access for bookings. The only booking module that talks to Prisma. */
export const bookingRepository = {
  /** The booking with that id together with its event, or null when there is none. */
  findById(id: string): Promise<BookingWithEvent | null> {
    return prisma.booking.findUnique({ where: { id }, include: { event: true } });
  },

  /** Every booking the user has made, with its event, most recently booked first. */
  findByUser(userId: string): Promise<BookingWithEvent[]> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: "desc" },
    });
  },

  /**
   * Takes the tickets from the event's seats and stores the booking, in one
   * transaction, but only while the event still has that many seats left.
   *
   * The seat count is checked by the database in the same statement that
   * lowers it: a competing booking that already updated the row holds its
   * lock, so this one waits, then sees the new count and matches no row if
   * the seats are gone. A count read earlier could already be stale.
   * @returns The stored booking, or null when too few seats were left (nothing is written).
   */
  createIfSeatsLeft(data: NewBooking): Promise<Booking | null> {
    return prisma.$transaction(async (tx) => {
      const { count } = await tx.event.updateMany({
        where: { id: data.eventId, seatsAvailable: { gte: data.tickets } },
        data: { seatsAvailable: { decrement: data.tickets } },
      });
      if (count === 0) {
        return null;
      }
      return tx.booking.create({ data });
    });
  },

  /**
   * Marks the booking as cancelled and gives its tickets back to the event's
   * seats, in one transaction, but only while the booking is still confirmed.
   *
   * The status is checked by the database in the same statement that changes
   * it: a competing cancel that already updated the row holds its lock, so
   * this one waits, then sees CANCELLED and matches no row. A status read
   * earlier could already be stale.
   * @returns The cancelled booking, or null when it was no longer confirmed (nothing is written).
   */
  cancelIfConfirmed(id: string): Promise<Booking | null> {
    return prisma.$transaction(async (tx) => {
      const { count } = await tx.booking.updateMany({
        where: { id, status: "CONFIRMED" },
        data: { status: "CANCELLED" },
      });
      if (count === 0) {
        return null;
      }
      const booking = await tx.booking.findUniqueOrThrow({ where: { id } });
      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });
      return booking;
    });
  },
};
