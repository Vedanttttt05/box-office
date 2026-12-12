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

  describe("validation of seats", () => {
    const BAD_SEATS = "Seats must be a whole number of at least 1";

    it.each([
      ["is missing", {}, BAD_SEATS],
      ["is zero", { seats: 0 }, BAD_SEATS],
      ["is negative", { seats: -5 }, BAD_SEATS],
      ["has a fraction", { seats: 1.5 }, BAD_SEATS],
      ["is a numeric string", { seats: "10" }, BAD_SEATS],
      ["is null", { seats: null }, BAD_SEATS],
      ["is far more than the database can hold (3,000,000,000)", { seats: 3_000_000_000 }, "Seats must not exceed 2147483647"],
    ])("answers 400 when seats %s and leaves the seats as they were", async (_case, body, message) => {
      const event = await insertEvent({ code: "ROCK-2027", seatsAvailable: 50 });

      const res = await addSeatsAs("ADMIN", event.id, body);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { code: "VALIDATION_ERROR", message } });
      expect(await seatsOf(event.id)).toBe(50);
    });
  });

  describe("when the event does not exist", () => {
    it.each([
      ["no event has that id", "6f1c2d3e-4b5a-4c7d-8e9f-0a1b2c3d4e5f"],
      ["the id is not a valid UUID", "not-a-uuid"],
    ])("answers 404 when %s and changes no other event", async (_case, id) => {
      const bystander = await insertEvent({ code: "ROCK-2027", seatsAvailable: 50 });

      const res = await addSeatsAs("ADMIN", id, { seats: 10 });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: { code: "EVENT_NOT_FOUND", message: "Event not found" } });
      expect(await seatsOf(bystander.id)).toBe(50);
    });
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
