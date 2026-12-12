import request from "supertest";
import app from "../app";
import { prisma } from "../lib/prisma";
import type { Event } from "../generated/prisma/client";
import { clearEvents, DAY_MS, insertEvent, insertUser, tokenFor, tokenOf, type TokenUser } from "./support/fixtures";

/** Sends GET /api/bookings/me as the given user. */
const myBookingsAs = (user: TokenUser) =>
  request(app).get("/api/bookings/me").set("Authorization", `Bearer ${tokenOf(user)}`);

/**
 * Stores a booking straight into the database with a chosen booking time,
 * so the order of the list does not depend on how fast the test runs.
 */
const insertBooking = (user: TokenUser, event: Event, tickets: number, bookedDaysAgo: number) =>
  prisma.booking.create({
    data: {
      userId: user.id,
      eventId: event.id,
      tickets,
      totalPrice: event.price.mul(tickets),
      bookedAt: new Date(Date.now() - bookedDaysAgo * DAY_MS),
    },
  });

/** How the list shows the event a booking is for. */
const eventSummary = (event: Event) => ({
  id: event.id,
  code: event.code,
  name: event.name,
  venue: event.venue,
  category: event.category,
  startsAt: event.startsAt.toISOString(),
});

beforeEach(async () => {
  await clearEvents();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /api/bookings/me", () => {
  it("lists only the signed-in user's bookings, newest first, with the event each is for", async () => {
    const [alice, bob] = await Promise.all([insertUser("alice@example.com"), insertUser("bob@example.com")]);
    const rock = await insertEvent({ code: "ROCK-2027", price: 250 });
    const jazz = await insertEvent({ code: "JAZZ-2027", price: 99.5, category: "CONCERT", startsInDays: 10 });
    const older = await insertBooking(alice, rock, 2, 3);
    const newer = await insertBooking(alice, jazz, 3, 1);
    await insertBooking(bob, rock, 4, 2);

    const res = await myBookingsAs(alice);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        id: newer.id,
        tickets: 3,
        totalPrice: 298.5,
        status: "CONFIRMED",
        bookedAt: newer.bookedAt.toISOString(),
        event: eventSummary(jazz),
      },
      {
        id: older.id,
        tickets: 2,
        totalPrice: 500,
        status: "CONFIRMED",
        bookedAt: older.bookedAt.toISOString(),
        event: eventSummary(rock),
      },
    ]);
  });

  it("shows the total actually paid, even after an admin changes the event's price", async () => {
    const alice = await insertUser();
    const rock = await insertEvent({ code: "ROCK-2027", price: 250 });
    await insertBooking(alice, rock, 2, 1);

    await request(app)
      .put(`/api/events/${rock.id}`)
      .set("Authorization", `Bearer ${tokenFor("ADMIN")}`)
      .send({ price: 999 })
      .expect(200);

    const res = await myBookingsAs(alice);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].totalPrice).toBe(500);
  });

  it("answers 200 with an empty list when the user has no bookings", async () => {
    const [alice, bob] = await Promise.all([insertUser("alice@example.com"), insertUser("bob@example.com")]);
    const rock = await insertEvent({ code: "ROCK-2027" });
    await insertBooking(bob, rock, 1, 1);

    const res = await myBookingsAs(alice);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  describe("access control", () => {
    it.each([
      ["no token is sent", undefined, { code: "AUTH_REQUIRED", message: "Authentication required" }],
      ["the token is invalid", "not-a-real-token", { code: "INVALID_TOKEN", message: "Invalid or expired token" }],
    ])("answers 401 when %s", async (_case, token, error) => {
      const req = request(app).get("/api/bookings/me");
      if (token) req.set("Authorization", `Bearer ${token}`);
      const res = await req;

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error });
    });
  });
});
