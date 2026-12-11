import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";
import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";
import { errorHandler } from "../middleware/errorHandler";

/**
 * A throwaway app with an admin-only route and a route open to any signed-in
 * user, mirroring how real routes will combine the two middlewares.
 */
const probeApp = express();
probeApp.get("/admin-only", requireAuth, requireRole("ADMIN"), (_req, res) => {
  res.status(200).json({ ok: true });
});
probeApp.get("/members", requireAuth, (_req, res) => {
  res.status(200).json({ ok: true });
});
// Misuse guard: requireRole without requireAuth in front of it.
probeApp.get("/role-without-auth", requireRole("ADMIN"), (_req, res) => {
  res.status(200).json({ ok: true });
});
probeApp.use(errorHandler);

const tokenFor = (role: "USER" | "ADMIN") =>
  jwt.sign({ sub: `${role.toLowerCase()}-id`, role }, process.env.JWT_SECRET!, { expiresIn: "1h" });

describe("requireRole middleware", () => {
  it("lets an ADMIN into an admin-only route", async () => {
    const res = await request(probeApp)
      .get("/admin-only")
      .set("Authorization", `Bearer ${tokenFor("ADMIN")}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it("rejects a normal USER from an admin-only route with 403 FORBIDDEN", async () => {
    const res = await request(probeApp)
      .get("/admin-only")
      .set("Authorization", `Bearer ${tokenFor("USER")}`);

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      error: { code: "FORBIDDEN", message: "You do not have permission to perform this action" },
    });
  });

  it("lets a normal USER into a route that only requires sign-in", async () => {
    const res = await request(probeApp)
      .get("/members")
      .set("Authorization", `Bearer ${tokenFor("USER")}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it("still answers 401 AUTH_REQUIRED, not 403, when no token is sent to an admin-only route", async () => {
    const res = await request(probeApp).get("/admin-only");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: { code: "AUTH_REQUIRED", message: "Authentication required" } });
  });

  it("answers 401 AUTH_REQUIRED if mounted without requireAuth, rather than letting anyone in", async () => {
    const res = await request(probeApp).get("/role-without-auth");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: { code: "AUTH_REQUIRED", message: "Authentication required" } });
  });
});
