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
});
