import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { ApiError, apiRequest } from "../api/client";
import { server } from "./support/server";

/** Runs the request and returns what it threw, failing the test if it did not throw. */
async function failureOf(request: Promise<unknown>): Promise<unknown> {
  try {
    await request;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the request to fail");
}

describe("apiRequest", () => {
  it("returns the parsed JSON body of a successful response", async () => {
    server.use(http.get("/api/events", () => HttpResponse.json([{ id: "e1" }])));

    await expect(apiRequest("/api/events")).resolves.toEqual([{ id: "e1" }]);
  });

  it("sends the body as JSON with the given method", async () => {
    let received: unknown;
    server.use(
      http.post("/api/events/e1/book", async ({ request }) => {
        received = {
          method: request.method,
          contentType: request.headers.get("content-type"),
          body: await request.json(),
        };
        return HttpResponse.json({ id: "b1" }, { status: 201 });
      }),
    );

    const result = await apiRequest("/api/events/e1/book", { method: "POST", body: { tickets: 2 } });

    expect(result).toEqual({ id: "b1" });
    expect(received).toEqual({ method: "POST", contentType: "application/json", body: { tickets: 2 } });
  });

  it("sends the token as a Bearer authorization header", async () => {
    let authorization: string | null = null;
    server.use(
      http.get("/api/bookings/me", ({ request }) => {
        authorization = request.headers.get("authorization");
        return HttpResponse.json([]);
      }),
    );

    await apiRequest("/api/bookings/me", { token: "abc.def.ghi" });

    expect(authorization).toBe("Bearer abc.def.ghi");
  });

  it("sends no authorization header without a token", async () => {
    let authorization: string | null = "unset";
    server.use(
      http.get("/api/events", ({ request }) => {
        authorization = request.headers.get("authorization");
        return HttpResponse.json([]);
      }),
    );

    await apiRequest("/api/events");

    expect(authorization).toBeNull();
  });

  it("resolves to undefined for 204 No Content", async () => {
    server.use(http.delete("/api/events/e1", () => new HttpResponse(null, { status: 204 })));

    await expect(apiRequest("/api/events/e1", { method: "DELETE" })).resolves.toBeUndefined();
  });

  describe("when the request fails", () => {
    it("throws an ApiError with the status, code and message of the error body", async () => {
      server.use(
        http.post("/api/auth/login", () =>
          HttpResponse.json(
            { error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } },
            { status: 401 },
          ),
        ),
      );

      const error = await failureOf(apiRequest("/api/auth/login", { method: "POST", body: {} }));

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 401, code: "INVALID_CREDENTIALS", message: "Invalid email or password" });
    });

    it("throws INTERNAL_ERROR when the error body is not in the API's error shape", async () => {
      server.use(http.get("/api/events", () => HttpResponse.text("Bad gateway", { status: 502 })));

      const error = await failureOf(apiRequest("/api/events"));

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 502, code: "INTERNAL_ERROR", message: "Something went wrong" });
    });

    it("throws NETWORK_ERROR when the server cannot be reached", async () => {
      server.use(http.get("/api/events", () => HttpResponse.error()));

      const error = await failureOf(apiRequest("/api/events"));

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
    });
  });
});
