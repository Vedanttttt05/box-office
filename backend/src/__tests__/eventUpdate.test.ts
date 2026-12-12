import request from "supertest";
import app from "../app";
import { prisma } from "../lib/prisma";
import type { Role } from "../generated/prisma/enums";
import { clearEvents, daysFromNow, insertEvent, tokenFor } from "./support/fixtures";

/** Sends PUT /api/events/:id as a signed-in user with the given role. */
const updateAs = (role: Role, id: string, body: object) =>
  request(app).put(`/api/events/${id}`).set("Authorization", `Bearer ${tokenFor(role)}`).send(body);

/** A complete, valid replacement for an event's details. */
const changes = {
  code: "ROCK-2028",
  name: "Rock Night Reloaded",
  venue: "Harbour Stadium",
  category: "CONCERT",
  startsAt: daysFromNow(60),
  price: 1999.99,
  seatsAvailable: 500,
};

beforeEach(clearEvents);

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PUT /api/events/:id", () => {
  it("lets an ADMIN replace an event's details and returns it with 200", async () => {
    const existing = await insertEvent({ code: "ROCK-2027" });

    const res = await updateAs("ADMIN", existing.id, changes);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: existing.id, ...changes });

    const stored = await prisma.event.findUnique({ where: { id: existing.id } });
    expect(stored).toMatchObject({
      code: "ROCK-2028",
      name: "Rock Night Reloaded",
      venue: "Harbour Stadium",
      category: "CONCERT",
      seatsAvailable: 500,
    });
    expect(stored!.startsAt.toISOString()).toBe(changes.startsAt);
    expect(stored!.price.toNumber()).toBe(1999.99);
  });

  it("leaves every other event untouched", async () => {
    const target = await insertEvent({ code: "TARGET" });
    const bystander = await insertEvent({ code: "BYSTANDER" });

    await updateAs("ADMIN", target.id, changes);

    const after = await prisma.event.findUnique({ where: { id: bystander.id } });
    expect(after).toEqual(bystander);
  });

  describe("when the event does not exist", () => {
    const NOT_FOUND = { error: { code: "EVENT_NOT_FOUND", message: "Event not found" } };

    it.each([
      ["no event has that id", "6f1c2d3e-4b5a-4c7d-8e9f-0a1b2c3d4e5f"],
      ["the id is not a valid UUID", "not-a-uuid"],
    ])("answers 404 when %s and changes nothing", async (_case, id) => {
      const existing = await insertEvent({ code: "ROCK-2027" });

      const res = await updateAs("ADMIN", id, changes);

      expect(res.status).toBe(404);
      expect(res.body).toEqual(NOT_FOUND);
      expect(await prisma.event.findMany()).toEqual([existing]);
    });
  });

  describe("event code uniqueness", () => {
    const CODE_TAKEN = { error: { code: "EVENT_CODE_TAKEN", message: "Event code is already in use" } };

    it("rejects another event's code with 409 and changes neither event", async () => {
      const target = await insertEvent({ code: "MY-CODE" });
      const other = await insertEvent({ code: "OTHER-CODE" });

      const res = await updateAs("ADMIN", target.id, { ...changes, code: "OTHER-CODE" });

      expect(res.status).toBe(409);
      expect(res.body).toEqual(CODE_TAKEN);
      expect(await prisma.event.findUnique({ where: { id: target.id } })).toEqual(target);
      expect(await prisma.event.findUnique({ where: { id: other.id } })).toEqual(other);
    });

    it("lets an event keep its own code while other details change", async () => {
      const target = await insertEvent({ code: "MY-CODE" });

      const res = await updateAs("ADMIN", target.id, { ...changes, code: "MY-CODE" });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ id: target.id, ...changes, code: "MY-CODE" });
    });

    it("rejects another event's code in a different letter case with 409", async () => {
      const target = await insertEvent({ code: "MY-CODE" });
      const other = await insertEvent({ code: "OTHER-CODE" });

      const res = await updateAs("ADMIN", target.id, { code: "other-code" });

      expect(res.status).toBe(409);
      expect(res.body).toEqual(CODE_TAKEN);
      expect(await prisma.event.findUnique({ where: { id: target.id } })).toEqual(target);
      expect(await prisma.event.findUnique({ where: { id: other.id } })).toEqual(other);
    });

    it("treats its own code in a different letter case as the same code", async () => {
      const target = await insertEvent({ code: "MY-CODE" });

      const res = await updateAs("ADMIN", target.id, { code: "my-code" });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe("MY-CODE");
      expect((await prisma.event.findUnique({ where: { id: target.id } }))!.code).toBe("MY-CODE");
    });
  });

  describe("partial updates and validation", () => {
    it("changes only the fields sent and keeps the rest", async () => {
      const existing = await insertEvent({ code: "ROCK-2027", price: 250 });

      const res = await updateAs("ADMIN", existing.id, { price: 999.5 });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        id: existing.id,
        code: "ROCK-2027",
        name: "Event ROCK-2027",
        venue: "Main Hall",
        category: "SPORTS",
        startsAt: existing.startsAt.toISOString(),
        price: 999.5,
        seatsAvailable: 50,
      });

      const stored = await prisma.event.findUnique({ where: { id: existing.id } });
      const { price: _oldPrice, updatedAt: _oldUpdatedAt, ...unchanged } = existing;
      expect(stored).toMatchObject(unchanged);
      expect(stored!.price.toNumber()).toBe(999.5);
    });

    it.each([
      ["the venue is blank", { venue: "   " }, "Venue is required"],
      [
        "the category is not a known one",
        { category: "COMEDY" },
        "Category must be one of CONCERT, CONFERENCE, SPORTS, THEATRE",
      ],
      ["the start time is in the past", { startsAt: "2020-01-01T19:00:00.000Z" }, "Start time must be in the future"],
      ["the price is negative", { price: -1 }, "Price must be a number of 0 or more"],
      [
        "the seats are not a whole number",
        { seatsAvailable: 10.5 },
        "Seats available must be a whole number of at least 1",
      ],
      ["the body is an empty object", {}, "At least one field must be provided"],
    ])("rejects with 400 when %s and leaves the event unchanged", async (_case, body, message) => {
      const existing = await insertEvent({ code: "ROCK-2027" });

      const res = await updateAs("ADMIN", existing.id, body);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { code: "VALIDATION_ERROR", message } });
      expect(await prisma.event.findUnique({ where: { id: existing.id } })).toEqual(existing);
    });

    it("rejects a request with no body at all with 400", async () => {
      const existing = await insertEvent({ code: "ROCK-2027" });

      const res = await request(app)
        .put(`/api/events/${existing.id}`)
        .set("Authorization", `Bearer ${tokenFor("ADMIN")}`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: { code: "VALIDATION_ERROR", message: "At least one field must be provided" },
      });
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
    ])("rejects the update when %s and leaves the event unchanged", async (_case, token, status, error) => {
      const existing = await insertEvent({ code: "ROCK-2027" });

      const req = request(app).put(`/api/events/${existing.id}`);
      if (token) req.set("Authorization", `Bearer ${token}`);
      const res = await req.send(changes);

      expect(res.status).toBe(status);
      expect(res.body).toEqual({ error });
      expect(await prisma.event.findUnique({ where: { id: existing.id } })).toEqual(existing);
    });
  });
});
