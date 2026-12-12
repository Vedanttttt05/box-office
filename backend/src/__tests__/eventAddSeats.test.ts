import request from "supertest";
import app from "../app";
import { prisma } from "../lib/prisma";
import type { Role } from "../generated/prisma/enums";
import { clearEvents, insertEvent, tokenFor } from "./support/fixtures";

/** Sends POST /api/events/:id/add-seats as a signed-in user with the given role. */
const addSeatsAs = (role: Role, eventId: string, body: object) =>
  request(app).post(`/api/events/${eventId}/add-seats`).set("Authorization", `Bearer ${tokenFor(role)}`).send(body);

const seatsOf = async (eventId: string) =>
  (await prisma.event.findUnique({ where: { id: eventId } }))!.seatsAvailable;

beforeEach(clearEvents);

afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/events/:id/add-seats", () => {
  it("lets an ADMIN add seats and returns the updated event with 200", async () => {
    const event = await insertEvent({ code: "ROCK-2027", price: 250, seatsAvailable: 50 });

    const res = await addSeatsAs("ADMIN", event.id, { seats: 10 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: event.id,
      code: "ROCK-2027",
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt.toISOString(),
      price: 250,
      seatsAvailable: 60,
    });
    expect(await seatsOf(event.id)).toBe(60);
  });

  describe("access control", () => {
    it.each([
      ["no token is sent", undefined, 401, { code: "AUTH_REQUIRED", message: "Authentication required" }],
      ["the token is invalid", "not-a-real-token", 401, { code: "INVALID_TOKEN", message: "Invalid or expired token" }],
      [
        "the user is not an ADMIN",
        tokenFor("USER"),
        403,
        { code: "FORBIDDEN", message: "You do not have permission to perform this action" },
      ],
    ])("refuses when %s and leaves the seats as they were", async (_case, token, status, error) => {
      const event = await insertEvent({ code: "ROCK-2027", seatsAvailable: 50 });

      const req = request(app).post(`/api/events/${event.id}/add-seats`).send({ seats: 10 });
      if (token) req.set("Authorization", `Bearer ${token}`);
      const res = await req;

      expect(res.status).toBe(status);
      expect(res.body).toEqual({ error });
      expect(await seatsOf(event.id)).toBe(50);
    });
  });
});
