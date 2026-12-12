import jwt from "jsonwebtoken";
import type { Response } from "supertest";
import { prisma } from "../../lib/prisma";
import type { EventCategory, Role } from "../../generated/prisma/enums";

/** Shared test helpers. Not a test suite: jest.config.js skips this folder. */

export const DAY_MS = 24 * 60 * 60 * 1000;

/** ISO 8601 date-time the given number of days from now (negative for the past). */
export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY_MS).toISOString();

/**
 * Signs a token the way the auth service does, for a user with the given role.
 * The user id is made up, so use tokenOf for routes that need a stored user.
 */
export const tokenFor = (role: Role) =>
  jwt.sign({ sub: `${role.toLowerCase()}-id`, role }, process.env.JWT_SECRET!, { expiresIn: "1h" });

/** A user as far as a token is concerned. */
export interface TokenUser {
  id: string;
  role: Role;
}

/** Signs a token for a stored user, the way the auth service does. */
export const tokenOf = (user: TokenUser) =>
  jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET!, { expiresIn: "1h" });

/**
 * Inserts a real USER account straight into the database, for routes that
 * store a reference to the signed-in user (such as bookings).
 */
export const insertUser = (email = "alice@example.com") =>
  prisma.user.create({ data: { name: "Alice", email, passwordHash: "not-a-real-hash" } });

export interface EventFixture {
  code: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  /** Negative for events that have already started. Defaults to 1 (tomorrow). */
  startsInDays?: number;
  price?: number;
  seatsAvailable?: number;
}

/**
 * Inserts an event straight into the database, bypassing the API's
 * validation, so tests can also create events that start in the past.
 * Defaults: name "Event <code>", venue "Main Hall", SPORTS, price 250, 50 seats.
 */
export const insertEvent = ({ startsInDays = 1, ...fields }: EventFixture) =>
  prisma.event.create({
    data: {
      name: `Event ${fields.code}`,
      venue: "Main Hall",
      category: "SPORTS",
      price: 250,
      seatsAvailable: 50,
      ...fields,
      startsAt: new Date(Date.now() + startsInDays * DAY_MS),
    },
  });

/** The codes of the events in a list response, in response order. */
export const codesOf = (res: Response): string[] => res.body.map((event: { code: string }) => event.code);

/** Removes every event, and the bookings that reference them first. */
export const clearEvents = async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
};
