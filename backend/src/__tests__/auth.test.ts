import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../app";
import { prisma } from "../lib/prisma";

/** A JWT is three base64url segments separated by dots. */
const JWT_SHAPE = /^[\w-]+\.[\w-]+\.[\w-]+$/;

/** Verifies a token with the app's secret and returns its claims. */
function decodeToken(token: string): jwt.JwtPayload {
  return jwt.verify(token, process.env.JWT_SECRET!) as jwt.JwtPayload;
}

const alice = { name: "Alice", email: "alice@example.com", password: "s3cret-pass" };

beforeEach(async () => {
  // Bookings reference users, so clear them first.
  await prisma.booking.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/auth/register", () => {
  it("creates a USER account and returns it with a token, without the password", async () => {
    const res = await request(app).post("/api/auth/register").send(alice);

    expect(res.status).toBe(201);
    expect(res.body.token).toMatch(JWT_SHAPE);
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: "Alice",
      email: "alice@example.com",
      role: "USER",
    });
  });

  it("stores a hash of the password, never the plain text", async () => {
    await request(app).post("/api/auth/register").send(alice);

    const stored = await prisma.user.findUnique({ where: { email: alice.email } });
    expect(stored).not.toBeNull();
    expect(stored!.passwordHash).not.toBe(alice.password);
  });

  it("issues a token signed with the app secret that carries the user's id and role", async () => {
    const res = await request(app).post("/api/auth/register").send(alice);

    const claims = decodeToken(res.body.token);
    expect(claims.sub).toBe(res.body.user.id);
    expect(claims.role).toBe("USER");
  });

  it("ignores a role sent in the body and still creates a USER", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...alice, role: "ADMIN" });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("USER");
    expect(decodeToken(res.body.token).role).toBe("USER");

    const stored = await prisma.user.findUnique({ where: { email: alice.email } });
    expect(stored!.role).toBe("USER");
  });

  it("rejects an email that is already registered with 409 and keeps the original account", async () => {
    await request(app).post("/api/auth/register").send(alice);

    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...alice, name: "Impostor" });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: { code: "EMAIL_TAKEN", message: "Email is already registered" },
    });

    const users = await prisma.user.findMany({ where: { email: alice.email } });
    expect(users).toHaveLength(1);
    expect(users[0].name).toBe("Alice");
  });

  describe("email normalization", () => {
    it("stores and returns the email in lowercase", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ ...alice, email: "Alice@Example.COM" });

      expect(res.status).toBe(201);
      expect(res.body.user.email).toBe("alice@example.com");
      expect(await prisma.user.findUnique({ where: { email: "alice@example.com" } })).not.toBeNull();
    });

    it("trims surrounding whitespace from the email", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ ...alice, email: "  alice@example.com  " });

      expect(res.status).toBe(201);
      expect(res.body.user.email).toBe("alice@example.com");
    });

    it("treats an email differing only in case as already registered", async () => {
      await request(app).post("/api/auth/register").send(alice);

      const res = await request(app)
        .post("/api/auth/register")
        .send({ ...alice, email: "ALICE@example.com" });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        error: { code: "EMAIL_TAKEN", message: "Email is already registered" },
      });
      expect(await prisma.user.count()).toBe(1);
    });
  });

  it("lets only one of several simultaneous registrations for the same email succeed", async () => {
    const attempts = 5;

    const responses = await Promise.all(
      Array.from({ length: attempts }, () => request(app).post("/api/auth/register").send(alice)),
    );

    const statuses = responses.map((res) => res.status).sort();
    expect(statuses).toEqual([201, 409, 409, 409, 409]);
    for (const res of responses.filter((r) => r.status === 409)) {
      expect(res.body).toEqual({
        error: { code: "EMAIL_TAKEN", message: "Email is already registered" },
      });
    }
    expect(await prisma.user.count({ where: { email: alice.email } })).toBe(1);
  });

  describe("input validation", () => {
    const { name: _omitted, ...aliceWithoutName } = alice;

    it.each([
      ["the name is missing", aliceWithoutName, "Name is required"],
      ["the name is only whitespace", { ...alice, name: "   " }, "Name is required"],
      ["the body is an empty object", {}, "Name is required"],
      ["the email is not a valid address", { ...alice, email: "not-an-email" }, "Email must be a valid email address"],
      ["the password is under 8 characters", { ...alice, password: "short12" }, "Password must be at least 8 characters"],
      ["the password is empty", { ...alice, password: "" }, "Password must be at least 8 characters"],
    ])("rejects with 400 when %s and creates no user", async (_case, body, message) => {
      const res = await request(app).post("/api/auth/register").send(body);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { code: "VALIDATION_ERROR", message } });
      expect(await prisma.user.count()).toBe(0);
    });

    it("rejects a request with no body at all with 400", async () => {
      const res = await request(app).post("/api/auth/register");

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { code: "VALIDATION_ERROR", message: "Name is required" } });
      expect(await prisma.user.count()).toBe(0);
    });

    it("rejects a malformed JSON body with 400, not 500", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .set("Content-Type", "application/json")
        .send('{"name": "Alice", "email": ');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: { code: "MALFORMED_JSON", message: "Request body is not valid JSON" },
      });
    });
  });
});

describe("POST /api/auth/login", () => {
  beforeEach(async () => {
    await request(app).post("/api/auth/register").send(alice);
  });

  it("returns a token and the user for valid credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: alice.email, password: alice.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toMatch(JWT_SHAPE);
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: "Alice",
      email: "alice@example.com",
      role: "USER",
    });
  });

  it("rejects a wrong password with 401", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: alice.email, password: "wrong-password" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" },
    });
  });

  it("issues a token that carries the user's id and role", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: alice.email, password: alice.password });

    const claims = decodeToken(res.body.token);
    expect(claims.sub).toBe(res.body.user.id);
    expect(claims.role).toBe("USER");
  });

  it("accepts the email in any letter case", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ALICE@Example.Com", password: alice.password });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("alice@example.com");
  });

  it("ignores whitespace around the email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "  alice@example.com  ", password: alice.password });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("alice@example.com");
  });

  it("rejects an email that has no account with the same 401 as a wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: alice.password });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" },
    });
  });

  describe("input validation", () => {
    it.each([
      ["the email is missing", { password: alice.password }, "Email is required"],
      ["the email is empty", { email: "", password: alice.password }, "Email is required"],
      ["the password is missing", { email: alice.email }, "Password is required"],
      ["the password is empty", { email: alice.email, password: "" }, "Password is required"],
      ["the body is an empty object", {}, "Email is required"],
    ])("rejects with 400 when %s", async (_case, body, message) => {
      const res = await request(app).post("/api/auth/login").send(body);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { code: "VALIDATION_ERROR", message } });
    });

    it("rejects a request with no body at all with 400", async () => {
      const res = await request(app).post("/api/auth/login");

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { code: "VALIDATION_ERROR", message: "Email is required" } });
    });
  });
});
