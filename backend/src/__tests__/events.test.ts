import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../app";
import { prisma } from "../lib/prisma";

/** Signs a token the way the auth service does, for a user with the given role. */
const tokenFor = (role: "USER" | "ADMIN") =>
  jwt.sign({ sub: `${role.toLowerCase()}-id`, role }, process.env.JWT_SECRET!, { expiresIn: "1h" });

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

const rockNight = {
  code: "ROCK-2027",
  name: "Rock Night",
  venue: "City Arena",
  category: "CONCERT",
  // Relative, so the fixture stays in the future however long the suite lives.
  startsAt: new Date(Date.now() + ONE_YEAR_MS).toISOString(),
  price: 1499.5,
  seatsAvailable: 200,
};

beforeEach(async () => {
  // Bookings reference events, so clear them first.
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/events", () => {
  it("lets an ADMIN create an event and returns it with 201", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${tokenFor("ADMIN")}`)
      .send(rockNight);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(String), ...rockNight });

    const stored = await prisma.event.findUnique({ where: { code: rockNight.code } });
    expect(stored).not.toBeNull();
    expect(stored!.name).toBe("Rock Night");
    expect(stored!.price.toNumber()).toBe(1499.5);
    expect(stored!.seatsAvailable).toBe(200);
  });

  describe("access control", () => {
    it("rejects a request with no token with 401 and creates no event", async () => {
      const res = await request(app).post("/api/events").send(rockNight);

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: { code: "AUTH_REQUIRED", message: "Authentication required" } });
      expect(await prisma.event.count()).toBe(0);
    });

    it("rejects an invalid token with 401 and creates no event", async () => {
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", "Bearer not-a-real-token")
        .send(rockNight);

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: { code: "INVALID_TOKEN", message: "Invalid or expired token" } });
      expect(await prisma.event.count()).toBe(0);
    });

    it("rejects a normal USER with 403 and creates no event", async () => {
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${tokenFor("USER")}`)
        .send(rockNight);

      expect(res.status).toBe(403);
      expect(res.body).toEqual({
        error: { code: "FORBIDDEN", message: "You do not have permission to perform this action" },
      });
      expect(await prisma.event.count()).toBe(0);
    });
  });

  describe("input validation", () => {
    const CODE_REQUIRED = "Code is required";
    const NAME_REQUIRED = "Name is required";
    const VENUE_REQUIRED = "Venue is required";
    const BAD_CATEGORY = "Category must be one of CONCERT, CONFERENCE, SPORTS, THEATRE";
    const BAD_START = "Start time must be a valid ISO 8601 date-time";
    const PAST_START = "Start time must be in the future";
    const BAD_PRICE = "Price must be a number of 0 or more";
    const PRICE_PRECISION = "Price must have at most 2 decimal places";
    const PRICE_TOO_HIGH = "Price must not exceed 99999999.99";
    const BAD_SEATS = "Seats available must be a whole number of at least 1";

    /** rockNight with one field removed. */
    const without = (field: keyof typeof rockNight) => {
      const { [field]: _omitted, ...rest } = rockNight;
      return rest;
    };

    it.each([
      ["the code is missing", without("code"), CODE_REQUIRED],
      ["the code is only whitespace", { ...rockNight, code: "   " }, CODE_REQUIRED],
      ["the name is missing", without("name"), NAME_REQUIRED],
      ["the name is only whitespace", { ...rockNight, name: "   " }, NAME_REQUIRED],
      ["the venue is missing", without("venue"), VENUE_REQUIRED],
      ["the venue is only whitespace", { ...rockNight, venue: "   " }, VENUE_REQUIRED],
      ["the category is missing", without("category"), BAD_CATEGORY],
      ["the category is not a known one", { ...rockNight, category: "COMEDY" }, BAD_CATEGORY],
      ["the start time is missing", without("startsAt"), BAD_START],
      ["the start time is not a date", { ...rockNight, startsAt: "not-a-date" }, BAD_START],
      ["the start time is in the past", { ...rockNight, startsAt: "2020-01-01T19:00:00.000Z" }, PAST_START],
      ["the price is missing", without("price"), BAD_PRICE],
      ["the price is negative", { ...rockNight, price: -1 }, BAD_PRICE],
      ["the price is a string", { ...rockNight, price: "100" }, BAD_PRICE],
      ["the price has more than 2 decimal places", { ...rockNight, price: 10.999 }, PRICE_PRECISION],
      ["the price is above the maximum", { ...rockNight, price: 100_000_000 }, PRICE_TOO_HIGH],
      ["the seats are missing", without("seatsAvailable"), BAD_SEATS],
      ["the seats are negative", { ...rockNight, seatsAvailable: -5 }, BAD_SEATS],
      ["the seats are zero", { ...rockNight, seatsAvailable: 0 }, BAD_SEATS],
      ["the seats are not a whole number", { ...rockNight, seatsAvailable: 10.5 }, BAD_SEATS],
      ["the body is an empty object", {}, CODE_REQUIRED],
    ])("rejects with 400 when %s and creates no event", async (_case, body, message) => {
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${tokenFor("ADMIN")}`)
        .send(body);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { code: "VALIDATION_ERROR", message } });
      expect(await prisma.event.count()).toBe(0);
    });

    it("rejects a request with no body at all with 400", async () => {
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${tokenFor("ADMIN")}`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { code: "VALIDATION_ERROR", message: CODE_REQUIRED } });
      expect(await prisma.event.count()).toBe(0);
    });

    it("accepts a free event with a price of 0", async () => {
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${tokenFor("ADMIN")}`)
        .send({ ...rockNight, price: 0 });

      expect(res.status).toBe(201);
      expect(res.body.price).toBe(0);
    });

    it("accepts the maximum price the database can store", async () => {
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${tokenFor("ADMIN")}`)
        .send({ ...rockNight, price: 99_999_999.99 });

      expect(res.status).toBe(201);
      expect(res.body.price).toBe(99_999_999.99);
    });
  });

  describe("event code uniqueness", () => {
    const CODE_TAKEN = { error: { code: "EVENT_CODE_TAKEN", message: "Event code is already in use" } };

    const createAsAdmin = (body: object) =>
      request(app).post("/api/events").set("Authorization", `Bearer ${tokenFor("ADMIN")}`).send(body);

    it("rejects a code that is already in use with 409 and keeps the original event", async () => {
      await createAsAdmin(rockNight);

      const res = await createAsAdmin({ ...rockNight, name: "Impostor Night" });

      expect(res.status).toBe(409);
      expect(res.body).toEqual(CODE_TAKEN);

      const events = await prisma.event.findMany({ where: { code: rockNight.code } });
      expect(events).toHaveLength(1);
      expect(events[0].name).toBe("Rock Night");
    });

    it("stores and returns the code in uppercase, trimmed", async () => {
      const res = await createAsAdmin({ ...rockNight, code: "  rock-2027  " });

      expect(res.status).toBe(201);
      expect(res.body.code).toBe("ROCK-2027");
      expect(await prisma.event.findUnique({ where: { code: "ROCK-2027" } })).not.toBeNull();
    });

    it("treats a code differing only in case as already in use", async () => {
      await createAsAdmin(rockNight);

      const res = await createAsAdmin({ ...rockNight, code: "Rock-2027" });

      expect(res.status).toBe(409);
      expect(res.body).toEqual(CODE_TAKEN);
      expect(await prisma.event.count()).toBe(1);
    });

    it("lets only one of several simultaneous creations with the same code succeed", async () => {
      const responses = await Promise.all(Array.from({ length: 5 }, () => createAsAdmin(rockNight)));

      const statuses = responses.map((res) => res.status).sort();
      expect(statuses).toEqual([201, 409, 409, 409, 409]);
      for (const res of responses.filter((r) => r.status === 409)) {
        expect(res.body).toEqual(CODE_TAKEN);
      }
      expect(await prisma.event.count()).toBe(1);
    });
  });
});

describe("GET /api/events", () => {
  const DAY_MS = 24 * 60 * 60 * 1000;

  /**
   * Inserts an event straight into the database, bypassing the API's
   * validation, so tests can also create events that start in the past.
   */
  const insertEvent = (code: string, startsInDays: number) =>
    prisma.event.create({
      data: {
        code,
        name: `Event ${code}`,
        venue: "Main Hall",
        category: "SPORTS",
        startsAt: new Date(Date.now() + startsInDays * DAY_MS),
        price: 250,
        seatsAvailable: 50,
      },
    });

  const listAs = (role: "USER" | "ADMIN") =>
    request(app).get("/api/events").set("Authorization", `Bearer ${tokenFor(role)}`);

  it("returns upcoming events to a signed-in user, earliest first", async () => {
    // Inserted out of date order, so the response order must come from sorting.
    await insertEvent("LATER", 30);
    await insertEvent("SOONEST", 1);
    await insertEvent("MIDDLE", 10);

    const res = await listAs("USER");

    expect(res.status).toBe(200);
    expect(res.body.map((event: { code: string }) => event.code)).toEqual(["SOONEST", "MIDDLE", "LATER"]);
  });

  it("returns each event in the same shape POST /api/events does", async () => {
    const stored = await insertEvent("SOONEST", 1);

    const res = await listAs("USER");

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

  it("hides events that have already started, including one that began an hour ago", async () => {
    await insertEvent("LAST_WEEK", -7);
    await insertEvent("AN_HOUR_AGO", -1 / 24);
    await insertEvent("TOMORROW", 1);

    const res = await listAs("USER");

    expect(res.status).toBe(200);
    expect(res.body.map((event: { code: string }) => event.code)).toEqual(["TOMORROW"]);
  });

  it("returns an empty list when every event is in the past", async () => {
    await insertEvent("LAST_WEEK", -7);

    const res = await listAs("USER");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("returns an empty list when there are no events", async () => {
    const res = await listAs("USER");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  describe("access control", () => {
    beforeEach(async () => {
      await insertEvent("TOMORROW", 1);
    });

    it("rejects a request with no token with 401", async () => {
      const res = await request(app).get("/api/events");

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: { code: "AUTH_REQUIRED", message: "Authentication required" } });
    });

    it("rejects an invalid token with 401", async () => {
      const res = await request(app).get("/api/events").set("Authorization", "Bearer not-a-real-token");

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: { code: "INVALID_TOKEN", message: "Invalid or expired token" } });
    });

    it("lets an ADMIN list events too", async () => {
      const res = await listAs("ADMIN");

      expect(res.status).toBe(200);
      expect(res.body.map((event: { code: string }) => event.code)).toEqual(["TOMORROW"]);
    });
  });
});
