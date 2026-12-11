import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";
import { requireAuth } from "../middleware/requireAuth";
import { errorHandler } from "../middleware/errorHandler";

/**
 * A throwaway app with one protected route, so the middleware is tested
 * on its own. The route echoes the user the middleware attached.
 */
const probeApp = express();
probeApp.get("/protected", requireAuth, (req, res) => {
  res.status(200).json({ user: req.user });
});
probeApp.use(errorHandler);

const secret = () => process.env.JWT_SECRET!;
const userId = "11111111-2222-3333-4444-555555555555";

const AUTH_REQUIRED = { error: { code: "AUTH_REQUIRED", message: "Authentication required" } };
const INVALID_TOKEN = { error: { code: "INVALID_TOKEN", message: "Invalid or expired token" } };

describe("requireAuth middleware", () => {
  it("lets a request with a valid Bearer token through and attaches the user's id and role", async () => {
    const token = jwt.sign({ sub: userId, role: "ADMIN" }, secret(), { expiresIn: "1h" });

    const res = await request(probeApp).get("/protected").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: { id: userId, role: "ADMIN" } });
  });

  describe("when no credentials are sent", () => {
    it("rejects a request without an Authorization header with 401 AUTH_REQUIRED", async () => {
      const res = await request(probeApp).get("/protected");

      expect(res.status).toBe(401);
      expect(res.body).toEqual(AUTH_REQUIRED);
    });

    it.each([
      ["a non-Bearer scheme", "Basic dXNlcjpwYXNz"],
      ["Bearer with no token", "Bearer "],
    ])("rejects %s with 401 AUTH_REQUIRED", async (_case, header) => {
      const res = await request(probeApp).get("/protected").set("Authorization", header);

      expect(res.status).toBe(401);
      expect(res.body).toEqual(AUTH_REQUIRED);
    });
  });

  describe("when the token cannot be trusted", () => {
    it.each([
      ["is not a JWT", () => "not-a-jwt"],
      ["is signed with a different secret", () => jwt.sign({ sub: userId, role: "USER" }, "some-other-secret")],
      [
        "has expired",
        () => jwt.sign({ sub: userId, role: "USER", exp: Math.floor(Date.now() / 1000) - 60 }, secret()),
      ],
    ])("rejects a token that %s with 401 INVALID_TOKEN", async (_case, makeToken) => {
      const res = await request(probeApp)
        .get("/protected")
        .set("Authorization", `Bearer ${makeToken()}`);

      expect(res.status).toBe(401);
      expect(res.body).toEqual(INVALID_TOKEN);
    });
  });
});
