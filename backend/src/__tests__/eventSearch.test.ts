import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../app";
import { prisma } from "../lib/prisma";
import type { EventCategory } from "../generated/prisma/enums";

/** Signs a token the way the auth service does, for a user with the given role. */
const tokenFor = (role: "USER" | "ADMIN") =>
  jwt.sign({ sub: `${role.toLowerCase()}-id`, role }, process.env.JWT_SECRET!, { expiresIn: "1h" });

const DAY_MS = 24 * 60 * 60 * 1000;

interface EventFixture {
  code: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  /** Negative for events that have already started. */
  startsInDays?: number;
  price?: number;
}

/**
 * Inserts an event straight into the database, bypassing the API's
 * validation, so tests can also create events that start in the past.
 */
const insertEvent = ({ startsInDays = 1, ...fields }: EventFixture) =>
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

/** Searches as a signed-in USER with the given query string parameters. */
const search = (query: Record<string, string> = {}) =>
  request(app).get("/api/events/search").query(query).set("Authorization", `Bearer ${tokenFor("USER")}`);

const codesOf = (res: request.Response) => res.body.map((event: { code: string }) => event.code);

beforeEach(async () => {
  // Bookings reference events, so clear them first.
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /api/events/search", () => {
  it("with no filters returns every upcoming event, soonest first", async () => {
    // Inserted out of date order, so the response order must come from sorting.
    await insertEvent({ code: "LATER", startsInDays: 30 });
    await insertEvent({ code: "PAST", startsInDays: -1 });
    await insertEvent({ code: "SOONEST", startsInDays: 1 });

    const res = await search();

    expect(res.status).toBe(200);
    expect(codesOf(res)).toEqual(["SOONEST", "LATER"]);
  });

  it("returns each event in the same shape GET /api/events does", async () => {
    const stored = await insertEvent({ code: "SOONEST" });

    const res = await search();

    expect(res.body).toEqual([
      {
        id: stored.id,
        code: "SOONEST",
        name: "Event SOONEST",
        venue: "Main Hall",
        category: "SPORTS",
        startsAt: stored.startsAt.toISOString(),
        price: 250,
        seatsAvailable: 50,
      },
    ]);
  });
});
