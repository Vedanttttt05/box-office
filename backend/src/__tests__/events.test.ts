import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../app";
import { prisma } from "../lib/prisma";

/** Signs a token the way the auth service does, for a user with the given role. */
const tokenFor = (role: "USER" | "ADMIN") =>
  jwt.sign({ sub: `${role.toLowerCase()}-id`, role }, process.env.JWT_SECRET!, { expiresIn: "1h" });

const rockNight = {
  code: "ROCK-2027",
  name: "Rock Night",
  venue: "City Arena",
  category: "CONCERT",
  startsAt: "2027-03-01T19:00:00.000Z",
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
});
