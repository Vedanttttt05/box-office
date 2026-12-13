import request from "supertest";
import app from "../app";

const routeNotFound = { error: { code: "ROUTE_NOT_FOUND", message: "Route not found" } };

describe("unknown routes", () => {
  it("responds to a path no route handles with 404 in the API's error shape", async () => {
    const res = await request(app).get("/api/nope");

    expect(res.status).toBe(404);
    expect(res.body).toEqual(routeNotFound);
  });

  it("responds to a known path called with an unsupported method the same way", async () => {
    const res = await request(app).delete("/api/health");

    expect(res.status).toBe(404);
    expect(res.body).toEqual(routeNotFound);
  });
});
