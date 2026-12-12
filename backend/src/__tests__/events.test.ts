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
});
