import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../app";
import { prisma } from "../lib/prisma";
import type { EventCategory } from "../generated/prisma/enums";

/** Signs a token the way the auth service does, for a user with the given role. */
const tokenFor = (role: "USER" | "ADMIN") =>
  jwt.sign({ sub: `${role.toLowerCase()}-id`, role }, process.env.JWT_SECRET!, { expiresIn: "1h" });

const DAY_MS = 24 * 60 * 60 * 1000;

/** ISO 8601 date-time the given number of days from now. */
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY_MS).toISOString();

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

  describe("text filters", () => {
    beforeEach(async () => {
      await insertEvent({ code: "ROCK", name: "Rock Night", venue: "City Arena", startsInDays: 1 });
      await insertEvent({ code: "HARD_ROCK", name: "Hard ROCK Live", venue: "Main Hall", startsInDays: 2 });
      await insertEvent({ code: "JAZZ", name: "Jazz Evening", venue: "Riverside Arena", startsInDays: 3 });
      await insertEvent({ code: "OLD_ROCK", name: "Rock Reunion", venue: "City Arena", startsInDays: -1 });
    });

    it("filters by part of the name, ignoring case", async () => {
      const res = await search({ name: "rOcK" });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["ROCK", "HARD_ROCK"]);
    });

    it("filters by part of the venue, ignoring case", async () => {
      const res = await search({ venue: "arena" });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["ROCK", "JAZZ"]);
    });

    it("returns 200 with an empty list when nothing matches", async () => {
      const res = await search({ name: "opera" });

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });

  describe("category filter", () => {
    beforeEach(async () => {
      await insertEvent({ code: "JAZZ_GIG", name: "Jazz Evening", category: "CONCERT", startsInDays: 5 });
      await insertEvent({ code: "ROCK_GIG", name: "Rock Night", category: "CONCERT", startsInDays: 1 });
      await insertEvent({ code: "ROCK_PLAY", name: "Rock of Ages", category: "THEATRE", startsInDays: 2 });
      await insertEvent({ code: "OLD_GIG", name: "Rock Reunion", category: "CONCERT", startsInDays: -1 });
    });

    it("returns only upcoming events in that category, soonest first", async () => {
      const res = await search({ category: "CONCERT" });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["ROCK_GIG", "JAZZ_GIG"]);
    });

    it("combines with the name filter", async () => {
      const res = await search({ category: "CONCERT", name: "rock" });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["ROCK_GIG"]);
    });
  });

  describe("date range filter", () => {
    let inFiveDays: Awaited<ReturnType<typeof insertEvent>>;

    beforeEach(async () => {
      await insertEvent({ code: "DAY_1", startsInDays: 1 });
      inFiveDays = await insertEvent({ code: "DAY_5", startsInDays: 5 });
      await insertEvent({ code: "DAY_10", startsInDays: 10 });
      await insertEvent({ code: "PAST", startsInDays: -2 });
    });

    it("returns only events starting between from and to", async () => {
      const res = await search({ from: daysFromNow(3), to: daysFromNow(7) });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["DAY_5"]);
    });

    it("with only from returns events starting on or after it", async () => {
      const res = await search({ from: daysFromNow(3) });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["DAY_5", "DAY_10"]);
    });

    it("with only to returns events starting on or before it", async () => {
      const res = await search({ to: daysFromNow(7) });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["DAY_1", "DAY_5"]);
    });

    it("includes an event starting exactly at from or exactly at to", async () => {
      const exactly = inFiveDays.startsAt.toISOString();

      const res = await search({ from: exactly, to: exactly });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["DAY_5"]);
    });

    it("treats a to with no time (YYYY-MM-DD) as the end of that day in UTC", async () => {
      // DAY_5 starts some time on this date, after midnight.
      const dayOfFive = inFiveDays.startsAt.toISOString().slice(0, 10);

      const res = await search({ to: dayOfFive });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["DAY_1", "DAY_5"]);
    });

    it("still hides past events when from is in the past", async () => {
      const res = await search({ from: daysFromNow(-7), to: daysFromNow(2) });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["DAY_1"]);
    });
  });

  describe("price range filter", () => {
    beforeEach(async () => {
      await insertEvent({ code: "FREE", price: 0, startsInDays: 1 });
      await insertEvent({ code: "CHEAP", price: 100, startsInDays: 2 });
      await insertEvent({ code: "MID", price: 250, startsInDays: 3 });
      await insertEvent({ code: "PRICEY", price: 500, startsInDays: 4 });
      await insertEvent({ code: "PAST_CHEAP", price: 100, startsInDays: -1 });
    });

    it("returns only events priced between minPrice and maxPrice, both inclusive", async () => {
      const res = await search({ minPrice: "100", maxPrice: "250" });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["CHEAP", "MID"]);
    });

    it("with only minPrice returns events priced at or above it", async () => {
      const res = await search({ minPrice: "250" });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["MID", "PRICEY"]);
    });

    it("with only maxPrice returns events priced at or below it, free ones included", async () => {
      const res = await search({ maxPrice: "100" });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["FREE", "CHEAP"]);
    });
  });

  describe("combining filters", () => {
    it("returns only upcoming events that match every filter, soonest first", async () => {
      const match = { name: "Rock Night", venue: "City Arena", category: "CONCERT" as const, startsInDays: 5, price: 250 };
      await insertEvent({ ...match, code: "MATCH_LATE", startsInDays: 6 });
      await insertEvent({ ...match, code: "MATCH_EARLY", name: "Rock Fest", venue: "Arena North", startsInDays: 4 });
      // Each of these misses exactly one filter.
      await insertEvent({ ...match, code: "WRONG_NAME", name: "Jazz Night" });
      await insertEvent({ ...match, code: "WRONG_VENUE", venue: "Main Hall" });
      await insertEvent({ ...match, code: "WRONG_CATEGORY", category: "THEATRE" });
      await insertEvent({ ...match, code: "TOO_LATE", startsInDays: 20 });
      await insertEvent({ ...match, code: "TOO_CHEAP", price: 50 });
      await insertEvent({ ...match, code: "TOO_PRICEY", price: 900 });
      await insertEvent({ ...match, code: "ALREADY_STARTED", startsInDays: -1 });

      const res = await search({
        name: "rock",
        venue: "arena",
        category: "CONCERT",
        from: daysFromNow(-3),
        to: daysFromNow(10),
        minPrice: "150",
        maxPrice: "500",
      });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["MATCH_EARLY", "MATCH_LATE"]);
    });
  });

  describe("input validation", () => {
    const BAD_FROM = "from must be a valid ISO 8601 date or date-time";
    const BAD_TO = "to must be a valid ISO 8601 date or date-time";
    const FROM_AFTER_TO = "from must not be after to";
    const BAD_CATEGORY = "Category must be one of CONCERT, CONFERENCE, SPORTS, THEATRE";
    const BAD_MIN_PRICE = "minPrice must be a number of 0 or more";
    const BAD_MAX_PRICE = "maxPrice must be a number of 0 or more";
    const MIN_ABOVE_MAX = "minPrice must not be greater than maxPrice";

    it.each([
      ["from is not a date", { from: "not-a-date" }, BAD_FROM],
      ["to is not a date", { to: "not-a-date" }, BAD_TO],
      ["from is after to", { from: daysFromNow(7), to: daysFromNow(3) }, FROM_AFTER_TO],
      ["the category is not a known one", { category: "COMEDY" }, BAD_CATEGORY],
      ["minPrice is negative", { minPrice: "-1" }, BAD_MIN_PRICE],
      ["minPrice is not a number", { minPrice: "abc" }, BAD_MIN_PRICE],
      ["maxPrice is negative", { maxPrice: "-1" }, BAD_MAX_PRICE],
      ["maxPrice is not a number", { maxPrice: "abc" }, BAD_MAX_PRICE],
      ["minPrice is greater than maxPrice", { minPrice: "300", maxPrice: "100" }, MIN_ABOVE_MAX],
    ])("rejects with 400 when %s", async (_case, query, message) => {
      const res = await search(query);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { code: "VALIDATION_ERROR", message } });
    });

    it("rejects a parameter given more than once with 400", async () => {
      const res = await request(app)
        .get("/api/events/search?name=rock&name=jazz")
        .set("Authorization", `Bearer ${tokenFor("USER")}`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { code: "VALIDATION_ERROR", message: "name must be a single value" } });
    });

    describe("empty values", () => {
      beforeEach(async () => {
        await insertEvent({ code: "SOONEST", startsInDays: 1 });
        await insertEvent({ code: "LATER", startsInDays: 5 });
        await insertEvent({ code: "PAST", startsInDays: -1 });
      });

      it("treats an empty minPrice as no filter", async () => {
        const res = await search({ minPrice: "" });

        expect(res.status).toBe(200);
        expect(codesOf(res)).toEqual(["SOONEST", "LATER"]);
      });

      it("treats every filter left empty as no filter and returns all upcoming events", async () => {
        const res = await search({
          name: "",
          venue: "",
          category: "",
          from: "",
          to: "",
          minPrice: "",
          maxPrice: "",
        });

        expect(res.status).toBe(200);
        expect(codesOf(res)).toEqual(["SOONEST", "LATER"]);
      });
    });

    it("accepts a from later on the same day as a date-only to", async () => {
      const stored = await insertEvent({ code: "DAY_5", startsInDays: 5 });
      const day = stored.startsAt.toISOString().slice(0, 10);

      const res = await search({ from: `${day}T00:00:00.000Z`, to: day });

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["DAY_5"]);
    });
  });

  describe("access control", () => {
    beforeEach(async () => {
      await insertEvent({ code: "TOMORROW" });
    });

    it("rejects a request with no token with 401", async () => {
      const res = await request(app).get("/api/events/search");

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: { code: "AUTH_REQUIRED", message: "Authentication required" } });
    });

    it("rejects an invalid token with 401", async () => {
      const res = await request(app).get("/api/events/search").set("Authorization", "Bearer not-a-real-token");

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: { code: "INVALID_TOKEN", message: "Invalid or expired token" } });
    });

    it("lets an ADMIN search too", async () => {
      const res = await request(app)
        .get("/api/events/search")
        .set("Authorization", `Bearer ${tokenFor("ADMIN")}`);

      expect(res.status).toBe(200);
      expect(codesOf(res)).toEqual(["TOMORROW"]);
    });
  });
});
