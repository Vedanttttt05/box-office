import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../app";
import { prisma } from "../lib/prisma";
import { clearEvents, insertEvent, tokenFor } from "./support/fixtures";

/** Inserts a real USER account, since every booking must point at an existing user. */
const insertUser = (email = "alice@example.com") =>
  prisma.user.create({ data: { name: "Alice", email, passwordHash: "not-a-real-hash" } });

/** Signs a token for a stored user, the way the auth service does. */
const tokenOf = (user: { id: string; role: string }) =>
  jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET!, { expiresIn: "1h" });

/** Sends POST /api/events/:id/book as the given user. */
const bookAs = (user: { id: string; role: string }, eventId: string, body: object) =>
  request(app).post(`/api/events/${eventId}/book`).set("Authorization", `Bearer ${tokenOf(user)}`).send(body);

beforeEach(async () => {
  await clearEvents();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/events/:id/book", () => {
  it("books the tickets for the signed-in user, answers 201 and takes the seats", async () => {
    const alice = await insertUser();
    const event = await insertEvent({ code: "ROCK-2027", price: 250 });

    const res = await bookAs(alice, event.id, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(String),
      eventId: event.id,
      userId: alice.id,
      tickets: 2,
      totalPrice: 500,
      status: "CONFIRMED",
      bookedAt: expect.any(String),
    });

    const stored = await prisma.booking.findUnique({ where: { id: res.body.id } });
    expect(stored).toMatchObject({ eventId: event.id, userId: alice.id, tickets: 2, status: "CONFIRMED" });
    expect(stored!.totalPrice.toNumber()).toBe(500);

    const after = await prisma.event.findUnique({ where: { id: event.id } });
    expect(after!.seatsAvailable).toBe(48);
  });

  it("keeps the total at the price paid when an admin changes the price later", async () => {
    const alice = await insertUser();
    const event = await insertEvent({ code: "ROCK-2027", price: 250 });
    const booked = await bookAs(alice, event.id, { tickets: 2 }).expect(201);

    await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${tokenFor("ADMIN")}`)
      .send({ price: 999 })
      .expect(200);

    const stored = await prisma.booking.findUnique({ where: { id: booked.body.id } });
    expect(stored!.totalPrice.toNumber()).toBe(500);
  });

  describe("validation of tickets", () => {
    const BAD_TICKETS = {
      error: { code: "VALIDATION_ERROR", message: "Tickets must be a whole number of at least 1" },
    };

    it.each([
      ["is missing", {}],
      ["is zero", { tickets: 0 }],
      ["is negative", { tickets: -2 }],
      ["has a fraction", { tickets: 1.5 }],
      ["is a numeric string", { tickets: "2" }],
      ["is null", { tickets: null }],
    ])("answers 400 when tickets %s and books nothing", async (_case, body) => {
      const alice = await insertUser();
      const event = await insertEvent({ code: "ROCK-2027" });

      const res = await bookAs(alice, event.id, body);

      expect(res.status).toBe(400);
      expect(res.body).toEqual(BAD_TICKETS);
      expect(await prisma.booking.count()).toBe(0);
      expect((await prisma.event.findUnique({ where: { id: event.id } }))!.seatsAvailable).toBe(50);
    });
  });

  describe("seat availability", () => {
    const NOT_ENOUGH_SEATS = { error: { code: "NOT_ENOUGH_SEATS", message: "Not enough seats available" } };

    it.each([
      ["one more than the seats left", 4],
      ["far more than the database can count (3,000,000,000)", 3_000_000_000],
    ])("answers 409 when the tickets are %s and books nothing", async (_case, tickets) => {
      const alice = await insertUser();
      const event = await insertEvent({ code: "ROCK-2027", seatsAvailable: 3 });

      const res = await bookAs(alice, event.id, { tickets });

      expect(res.status).toBe(409);
      expect(res.body).toEqual(NOT_ENOUGH_SEATS);
      expect(await prisma.booking.count()).toBe(0);
      expect((await prisma.event.findUnique({ where: { id: event.id } }))!.seatsAvailable).toBe(3);
    });

    it("lets a user book exactly the seats left, leaving 0", async () => {
      const alice = await insertUser();
      const event = await insertEvent({ code: "ROCK-2027", seatsAvailable: 3 });

      const res = await bookAs(alice, event.id, { tickets: 3 });

      expect(res.status).toBe(201);
      expect((await prisma.event.findUnique({ where: { id: event.id } }))!.seatsAvailable).toBe(0);
    });

    it("answers 409 when the event is sold out", async () => {
      const alice = await insertUser();
      const event = await insertEvent({ code: "ROCK-2027", seatsAvailable: 0 });

      const res = await bookAs(alice, event.id, { tickets: 1 });

      expect(res.status).toBe(409);
      expect(res.body).toEqual(NOT_ENOUGH_SEATS);
      expect(await prisma.booking.count()).toBe(0);
    });
  });

  describe("when the event has already started", () => {
    it.each([
      ["an hour ago", -1 / 24],
      ["yesterday", -1],
    ])("answers 409 when it started %s and books nothing", async (_case, startsInDays) => {
      const alice = await insertUser();
      const event = await insertEvent({ code: "ROCK-2027", startsInDays });

      const res = await bookAs(alice, event.id, { tickets: 2 });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        error: { code: "EVENT_ALREADY_STARTED", message: "Event has already started" },
      });
      expect(await prisma.booking.count()).toBe(0);
      expect((await prisma.event.findUnique({ where: { id: event.id } }))!.seatsAvailable).toBe(50);
    });
  });

  describe("when the event does not exist", () => {
    it.each([
      ["no event has that id", "6f1c2d3e-4b5a-4c7d-8e9f-0a1b2c3d4e5f"],
      ["the id is not a valid UUID", "not-a-uuid"],
    ])("answers 404 when %s and books nothing", async (_case, id) => {
      const alice = await insertUser();

      const res = await bookAs(alice, id, { tickets: 2 });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: { code: "EVENT_NOT_FOUND", message: "Event not found" } });
      expect(await prisma.booking.count()).toBe(0);
    });
  });

  describe("access control", () => {
    it.each([
      ["no token is sent", undefined, { code: "AUTH_REQUIRED", message: "Authentication required" }],
      ["the token is invalid", "not-a-real-token", { code: "INVALID_TOKEN", message: "Invalid or expired token" }],
    ])("answers 401 when %s and books nothing", async (_case, token, error) => {
      const event = await insertEvent({ code: "ROCK-2027" });

      const req = request(app).post(`/api/events/${event.id}/book`).send({ tickets: 2 });
      if (token) req.set("Authorization", `Bearer ${token}`);
      const res = await req;

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error });
      expect(await prisma.booking.count()).toBe(0);
      expect((await prisma.event.findUnique({ where: { id: event.id } }))!.seatsAvailable).toBe(50);
    });
  });

  describe("when two people book the last seat at the same time", () => {
    it("lets exactly one of them have it and never takes the seats below 0", async () => {
      // Inserted together so the pool already holds a database connection for each booking;
      // otherwise the second booking waits for a new connection and never overlaps the first.
      const [alice, bob] = await Promise.all([insertUser("alice@example.com"), insertUser("bob@example.com")]);
      const event = await insertEvent({ code: "ROCK-2027", seatsAvailable: 1 });

      // Both requests are in flight together; neither waits for the other.
      const responses = await Promise.all([
        bookAs(alice, event.id, { tickets: 1 }),
        bookAs(bob, event.id, { tickets: 1 }),
      ]);

      const statuses = responses.map((res) => res.status).sort();
      expect(statuses).toEqual([201, 409]);
      const loser = responses.find((res) => res.status === 409)!;
      expect(loser.body).toEqual({ error: { code: "NOT_ENOUGH_SEATS", message: "Not enough seats available" } });

      expect(await prisma.booking.count()).toBe(1);
      expect((await prisma.event.findUnique({ where: { id: event.id } }))!.seatsAvailable).toBe(0);
    });
  });
});
