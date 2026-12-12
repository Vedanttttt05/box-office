import request from "supertest";
import app from "../app";
import { prisma } from "../lib/prisma";
import type { Role } from "../generated/prisma/enums";
import { clearEvents, insertEvent, tokenFor } from "./support/fixtures";

/** Sends DELETE /api/events/:id as a signed-in user with the given role. */
const deleteAs = (role: Role, id: string) =>
  request(app).delete(`/api/events/${id}`).set("Authorization", `Bearer ${tokenFor(role)}`);

beforeEach(clearEvents);

afterAll(async () => {
  await prisma.$disconnect();
});

describe("DELETE /api/events/:id", () => {
  it("lets an ADMIN delete an event and answers 204 with no body", async () => {
    const existing = await insertEvent({ code: "ROCK-2027" });

    const res = await deleteAs("ADMIN", existing.id);

    expect(res.status).toBe(204);
    expect(res.text).toBe("");
    expect(await prisma.event.findUnique({ where: { id: existing.id } })).toBeNull();
  });

  it("leaves every other event in place", async () => {
    const target = await insertEvent({ code: "TARGET" });
    const bystander = await insertEvent({ code: "BYSTANDER" });

    await deleteAs("ADMIN", target.id);

    expect(await prisma.event.findMany()).toEqual([bystander]);
  });

  describe("when the event does not exist", () => {
    it.each([
      ["no event has that id", "6f1c2d3e-4b5a-4c7d-8e9f-0a1b2c3d4e5f"],
      ["the id is not a valid UUID", "not-a-uuid"],
    ])("answers 404 when %s and deletes nothing", async (_case, id) => {
      const existing = await insertEvent({ code: "ROCK-2027" });

      const res = await deleteAs("ADMIN", id);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: { code: "EVENT_NOT_FOUND", message: "Event not found" } });
      expect(await prisma.event.findMany()).toEqual([existing]);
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
    ])("refuses the delete when %s and keeps the event", async (_case, token, status, error) => {
      const existing = await insertEvent({ code: "ROCK-2027" });

      const req = request(app).delete(`/api/events/${existing.id}`);
      if (token) req.set("Authorization", `Bearer ${token}`);
      const res = await req;

      expect(res.status).toBe(status);
      expect(res.body).toEqual({ error });
      expect(await prisma.event.findUnique({ where: { id: existing.id } })).toEqual(existing);
    });
  });
});
