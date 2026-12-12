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
