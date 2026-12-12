import type { MyBooking } from "../../api/types";

/** The tabs of My tickets. */
export type TicketTab = "upcoming" | "past" | "cancelled";

export const TICKET_TABS: readonly { value: TicketTab; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "cancelled", label: "Cancelled" },
];

/** The tab named in the address, or Upcoming when none (or no real one) is. */
export function tabFrom(value: string | null): TicketTab {
  return value === "past" || value === "cancelled" ? value : "upcoming";
}

/**
 * Bookings by tab, as of `now`: confirmed ones for events still to come,
 * soonest first; confirmed ones for events that have started, latest first;
 * and cancelled ones, most recently booked first, as the API lists them.
 */
export function groupBookings(bookings: MyBooking[], now: number): Record<TicketTab, MyBooking[]> {
  const startOf = (booking: MyBooking) => Date.parse(booking.event.startsAt);
  const confirmed = bookings.filter((booking) => booking.status === "CONFIRMED");
  return {
    upcoming: confirmed.filter((booking) => startOf(booking) > now).sort((a, b) => startOf(a) - startOf(b)),
    past: confirmed.filter((booking) => startOf(booking) <= now).sort((a, b) => startOf(b) - startOf(a)),
    cancelled: bookings.filter((booking) => booking.status === "CANCELLED"),
  };
}
