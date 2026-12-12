import request from "supertest";
import app from "../app";
import { prisma } from "../lib/prisma";
import { clearEvents, insertEvent, insertUser, tokenOf, type TokenUser } from "./support/fixtures";

/** Books tickets through the API, so the seats are really taken, and returns the booking. */
const book = async (user: TokenUser, eventId: string, tickets: number) => {
  const res = await request(app)
    .post(`/api/events/${eventId}/book`)
    .set("Authorization", `Bearer ${tokenOf(user)}`)
    .send({ tickets })
    .expect(201);
  return res.body as { id: string; bookedAt: string };
};

/** Sends POST /api/bookings/:id/cancel as the given user. */
const cancelAs = (user: TokenUser, bookingId: string) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set("Authorization", `Bearer ${tokenOf(user)}`);

const seatsOf = async (eventId: string) =>
  (await prisma.event.findUnique({ where: { id: eventId } }))!.seatsAvailable;

const statusOf = async (bookingId: string) =>
  (await prisma.booking.findUnique({ where: { id: bookingId } }))!.status;

beforeEach(async () => {
  await clearEvents();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/bookings/:id/cancel", () => {
  it("lets the user who booked cancel, answers 200 and gives the seats back", async () => {
    const alice = await insertUser();
    const event = await insertEvent({ code: "ROCK-2027", price: 250, seatsAvailable: 50 });
    const booking = await book(alice, event.id, 2);
    expect(await seatsOf(event.id)).toBe(48);

    const res = await cancelAs(alice, booking.id);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: booking.id,
      eventId: event.id,
      userId: alice.id,
      tickets: 2,
      totalPrice: 500,
      status: "CANCELLED",
      bookedAt: booking.bookedAt,
    });
    expect(await statusOf(booking.id)).toBe("CANCELLED");
    expect(await seatsOf(event.id)).toBe(50);

    // Still in the user's own list, now marked as cancelled rather than removed.
    const mine = await request(app).get("/api/bookings/me").set("Authorization", `Bearer ${tokenOf(alice)}`);
    expect(mine.body).toEqual([expect.objectContaining({ id: booking.id, status: "CANCELLED" })]);
  });

  describe("when the booking is not the user's to cancel", () => {
    const NOT_FOUND = { error: { code: "BOOKING_NOT_FOUND", message: "Booking not found" } };

    it("answers 404 for another user's booking, as if it did not exist, and changes nothing", async () => {
      const [alice, bob] = await Promise.all([insertUser("alice@example.com"), insertUser("bob@example.com")]);
      const event = await insertEvent({ code: "ROCK-2027", seatsAvailable: 50 });
      const alicesBooking = await book(alice, event.id, 2);

      const res = await cancelAs(bob, alicesBooking.id);

      expect(res.status).toBe(404);
      expect(res.body).toEqual(NOT_FOUND);
      expect(await statusOf(alicesBooking.id)).toBe("CONFIRMED");
      expect(await seatsOf(event.id)).toBe(48);
    });

    it.each([
      ["no booking has that id", "6f1c2d3e-4b5a-4c7d-8e9f-0a1b2c3d4e5f"],
      ["the id is not a valid UUID", "not-a-uuid"],
    ])("answers 404 when %s", async (_case, id) => {
      const alice = await insertUser();

      const res = await cancelAs(alice, id);

      expect(res.status).toBe(404);
      expect(res.body).toEqual(NOT_FOUND);
    });
  });

  describe("when the booking is already cancelled", () => {
    it("answers 409 to a second cancel and does not give the seats back twice", async () => {
      const alice = await insertUser();
      const event = await insertEvent({ code: "ROCK-2027", seatsAvailable: 50 });
      const booking = await book(alice, event.id, 2);
      await cancelAs(alice, booking.id).expect(200);
      expect(await seatsOf(event.id)).toBe(50);

      const res = await cancelAs(alice, booking.id);

      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        error: { code: "BOOKING_ALREADY_CANCELLED", message: "Booking is already cancelled" },
      });
      expect(await statusOf(booking.id)).toBe("CANCELLED");
      expect(await seatsOf(event.id)).toBe(50);
    });
  });

  describe("when the same booking is cancelled twice at the same time", () => {
    it("lets exactly one cancel through and gives the seats back only once", async () => {
      const alice = await insertUser();
      const event = await insertEvent({ code: "ROCK-2027", seatsAvailable: 50 });
      const booking = await book(alice, event.id, 2);

      // Read together so the pool already holds a database connection for each cancel;
      // otherwise the second cancel waits for a new connection and never overlaps the first.
      expect(await Promise.all([seatsOf(event.id), statusOf(booking.id)])).toEqual([48, "CONFIRMED"]);

      // Both requests are in flight together, as from two open tabs; neither waits for the other.
      const responses = await Promise.all([cancelAs(alice, booking.id), cancelAs(alice, booking.id)]);

      const statuses = responses.map((res) => res.status).sort();
      expect(statuses).toEqual([200, 409]);
      const loser = responses.find((res) => res.status === 409)!;
      expect(loser.body).toEqual({
        error: { code: "BOOKING_ALREADY_CANCELLED", message: "Booking is already cancelled" },
      });

      expect(await statusOf(booking.id)).toBe("CANCELLED");
      expect(await seatsOf(event.id)).toBe(50);
    });
  });

  describe("when the event has already started", () => {
    it.each([
      ["an hour ago", -1 / 24],
      ["yesterday", -1],
    ])("answers 409 when it started %s and changes nothing", async (_case, startsInDays) => {
      const alice = await insertUser();
      // 2 of its seats already taken by Alice's booking, made before the event started.
      const event = await insertEvent({ code: "ROCK-2027", price: 250, seatsAvailable: 48, startsInDays });
      const booking = await prisma.booking.create({
        data: { userId: alice.id, eventId: event.id, tickets: 2, totalPrice: 500 },
      });

      const res = await cancelAs(alice, booking.id);

      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        error: { code: "EVENT_ALREADY_STARTED", message: "Event has already started" },
      });
      expect(await statusOf(booking.id)).toBe("CONFIRMED");
      expect(await seatsOf(event.id)).toBe(48);
    });
  });

  describe("access control", () => {
    it.each([
      ["no token is sent", undefined, { code: "AUTH_REQUIRED", message: "Authentication required" }],
      ["the token is invalid", "not-a-real-token", { code: "INVALID_TOKEN", message: "Invalid or expired token" }],
    ])("answers 401 when %s and cancels nothing", async (_case, token, error) => {
      const alice = await insertUser();
      const event = await insertEvent({ code: "ROCK-2027", seatsAvailable: 50 });
      const booking = await book(alice, event.id, 2);

      const req = request(app).post(`/api/bookings/${booking.id}/cancel`);
      if (token) req.set("Authorization", `Bearer ${token}`);
      const res = await req;

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error });
      expect(await statusOf(booking.id)).toBe("CONFIRMED");
      expect(await seatsOf(event.id)).toBe(48);
    });
  });
});
