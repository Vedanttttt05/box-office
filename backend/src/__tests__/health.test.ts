import request from "supertest";
import app from "../app";

describe("GET /api/health", () => {
  it("responds with 200 and an ok status", async () => {
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});
