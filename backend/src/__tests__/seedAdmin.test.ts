import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../app";
import { prisma } from "../lib/prisma";
import { seedAdmin } from "../seed/seedAdmin";

/** Stand-in for process.env; the seed reads the admin's details from here. */
const env = {
  ADMIN_EMAIL: "admin@example.com",
  ADMIN_PASSWORD: "admin-pass-123",
  ADMIN_NAME: "Site Admin",
};

const login = (email: string, password: string) =>
  request(app).post("/api/auth/login").send({ email, password });

beforeEach(async () => {
  await prisma.booking.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("seedAdmin", () => {
  it("creates an ADMIN user from ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_NAME", async () => {
    await seedAdmin(env);

    const admin = await prisma.user.findUnique({ where: { email: "admin@example.com" } });
    expect(admin).toMatchObject({ name: "Site Admin", email: "admin@example.com", role: "ADMIN" });
    expect(admin!.passwordHash).not.toBe(env.ADMIN_PASSWORD);
  });

  it("produces an admin who can log in and receives an ADMIN token", async () => {
    await seedAdmin(env);

    const res = await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD);

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe("ADMIN");
    const claims = jwt.verify(res.body.token, process.env.JWT_SECRET!) as jwt.JwtPayload;
    expect(claims.role).toBe("ADMIN");
  });

  it('defaults the name to "Admin" when ADMIN_NAME is not set', async () => {
    const { ADMIN_NAME: _unset, ...withoutName } = env;

    await seedAdmin(withoutName);

    const admin = await prisma.user.findUnique({ where: { email: "admin@example.com" } });
    expect(admin!.name).toBe("Admin");
  });

  it("trims and lowercases ADMIN_EMAIL the same way registration does", async () => {
    await seedAdmin({ ...env, ADMIN_EMAIL: "  Admin@Example.COM " });

    expect(await prisma.user.findUnique({ where: { email: "admin@example.com" } })).not.toBeNull();
  });

  it("is safe to run more than once: still exactly one admin", async () => {
    await seedAdmin(env);
    await seedAdmin(env);

    expect(await prisma.user.count()).toBe(1);
    expect(await prisma.user.count({ where: { role: "ADMIN" } })).toBe(1);
  });

  it("promotes an existing user with that email to ADMIN and resets the password from env", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ name: "Early Bird", email: env.ADMIN_EMAIL, password: "old-password" });

    await seedAdmin(env);

    const admin = await prisma.user.findUnique({ where: { email: env.ADMIN_EMAIL } });
    expect(admin!.role).toBe("ADMIN");
    expect((await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD)).status).toBe(200);
    expect((await login(env.ADMIN_EMAIL, "old-password")).status).toBe(401);
  });

  describe("configuration errors", () => {
    const { ADMIN_EMAIL: _e, ...withoutEmail } = env;
    const { ADMIN_PASSWORD: _p, ...withoutPassword } = env;

    it.each([
      ["ADMIN_EMAIL is missing", withoutEmail, "ADMIN_EMAIL is required"],
      ["ADMIN_EMAIL is not an email", { ...env, ADMIN_EMAIL: "not-an-email" }, "ADMIN_EMAIL must be a valid email address"],
      ["ADMIN_PASSWORD is missing", withoutPassword, "ADMIN_PASSWORD is required"],
      ["ADMIN_PASSWORD is under 8 characters", { ...env, ADMIN_PASSWORD: "short12" }, "ADMIN_PASSWORD must be at least 8 characters"],
    ])("refuses to run when %s and creates no user", async (_case, badEnv, message) => {
      await expect(seedAdmin(badEnv)).rejects.toThrow(message);

      expect(await prisma.user.count()).toBe(0);
    });
  });
});
