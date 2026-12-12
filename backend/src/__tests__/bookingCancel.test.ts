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
