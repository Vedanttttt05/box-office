/** Shapes the backend sends, kept local so the tests describe the API rather than the app's own types. */
type Role = "USER" | "ADMIN";

interface UserJson {
  id: string;
  name: string;
  email: string;
  role: Role;
}

/** base64url, as used by JWTs. */
const base64Url = (value: object) =>
  btoa(JSON.stringify(value)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/**
 * A JWT-shaped token like the backend issues. The frontend never checks the
 * signature, only reads the claims, so a fixed one is enough.
 * @param expiresInSeconds From now; negative for a token that has already expired.
 */
export function fakeToken(user: UserJson, expiresInSeconds = 24 * 60 * 60): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return `${base64Url({ alg: "HS256", typ: "JWT" })}.${base64Url({ sub: user.id, role: user.role, exp })}.signature`;
}

export const ada: UserJson = { id: "user-ada", name: "Ada Lovelace", email: "ada@example.com", role: "USER" };

export const admin: UserJson = { id: "user-admin", name: "Grace Hopper", email: "admin@example.com", role: "ADMIN" };

/** The body of a successful POST /api/auth/login or /register. */
export const authResultFor = (user: UserJson) => ({ token: fakeToken(user), user });

/** The body of an error response, in the one shape every API error has. */
export const errorBody = (code: string, message: string) => ({ error: { code, message } });

/** Where the app keeps the session between visits. */
export const SESSION_KEY = "box-office.session";

/**
 * Starts the test signed in as `user`, as if they had signed in on an earlier visit.
 * @param expiresInSeconds From now; negative for a session that has already expired.
 */
export function signInAs(user: UserJson, expiresInSeconds?: number): string {
  const token = fakeToken(user, expiresInSeconds);
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token, user }));
  return token;
}

export interface EventJson {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: "CONCERT" | "CONFERENCE" | "SPORTS" | "THEATRE";
  /** ISO 8601, as the backend sends it. */
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

/** An upcoming event as GET /api/events lists it. 2027-03-14T14:00Z is a Sunday, 2:00 pm UTC. */
export function anEvent(overrides: Partial<EventJson> = {}): EventJson {
  return {
    id: "event-neon",
    code: "NEON-27",
    name: "Neon Harbour Live",
    venue: "Harbour Arena",
    category: "CONCERT",
    startsAt: "2027-03-14T14:00:00.000Z",
    price: 1200,
    seatsAvailable: 312,
    ...overrides,
  };
}

export interface BookingJson {
  id: string;
  eventId: string;
  userId: string;
  tickets: number;
  totalPrice: number;
  status: "CONFIRMED" | "CANCELLED";
  /** ISO 8601, as the backend sends it. */
  bookedAt: string;
}

/** A booking as POST /api/events/:id/book returns it. Its reference is B7C1D2E3. */
export function aBooking(overrides: Partial<BookingJson> = {}): BookingJson {
  return {
    id: "b7c1d2e3-4f50-4a6b-8c9d-0e1f2a3b4c5d",
    eventId: "event-neon",
    userId: ada.id,
    tickets: 1,
    totalPrice: 1200,
    status: "CONFIRMED",
    bookedAt: "2026-12-13T10:00:00.000Z",
    ...overrides,
  };
}

export interface MyBookingJson extends Omit<BookingJson, "eventId" | "userId"> {
  event: Omit<EventJson, "price" | "seatsAvailable">;
}

/**
 * One of the user's bookings as GET /api/bookings/me lists it: confirmed,
 * 2 tickets for Neon Harbour Live. Its reference is B7C1D2E3.
 */
export function aMyBooking(
  overrides: Partial<Omit<MyBookingJson, "event">> & { event?: Partial<MyBookingJson["event"]> } = {},
): MyBookingJson {
  const { price: _price, seatsAvailable: _seats, ...event } = anEvent();
  return {
    id: "b7c1d2e3-4f50-4a6b-8c9d-0e1f2a3b4c5d",
    tickets: 2,
    totalPrice: 2400,
    status: "CONFIRMED",
    bookedAt: "2026-12-13T10:00:00.000Z",
    ...overrides,
    event: { ...event, ...overrides.event },
  };
}
