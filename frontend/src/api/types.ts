/** Mirrors PublicUser and AuthResult in backend/src/services/authService.ts. */
export type Role = "USER" | "ADMIN";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

/** What a successful sign-in or registration returns. */
export interface AuthResult {
  token: string;
  user: User;
}

/** Mirrors the EventCategory enum in backend/prisma/schema.prisma. */
export type Category = "CONCERT" | "CONFERENCE" | "SPORTS" | "THEATRE";

/** Mirrors PublicEvent in backend/src/services/eventService.ts. */
export interface Event {
  id: string;
  /** Human-facing identifier, unique and uppercase. */
  code: string;
  name: string;
  venue: string;
  category: Category;
  /** ISO 8601 date-time. */
  startsAt: string;
  /** Per ticket, in rupees, at most 2 decimal places. */
  price: number;
  seatsAvailable: number;
}

/** Mirrors the BookingStatus enum in backend/prisma/schema.prisma. */
export type BookingStatus = "CONFIRMED" | "CANCELLED";

/** Mirrors PublicBooking in backend/src/services/bookingService.ts. */
export interface Booking {
  id: string;
  eventId: string;
  userId: string;
  tickets: number;
  /** What was paid, fixed when booked: the price then times the tickets. */
  totalPrice: number;
  status: BookingStatus;
  /** ISO 8601 date-time. */
  bookedAt: string;
}

/** An event as POST /api/events takes it: everything but the id the server gives it. */
export type NewEvent = Omit<Event, "id">;

/** The body of PUT /api/events/:id: only the fields to change. */
export type EventUpdate = Partial<NewEvent>;

/**
 * One of the user's own bookings, as GET /api/bookings/me lists them. Mirrors
 * MyBooking in backend/src/services/bookingService.ts: the event comes without
 * its current price, since totalPrice is what was paid.
 */
export interface MyBooking extends Omit<Booking, "eventId" | "userId"> {
  event: Omit<Event, "price" | "seatsAvailable">;
}
