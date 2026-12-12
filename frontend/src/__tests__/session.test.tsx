import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { ada, authResultFor, SESSION_KEY, signInAs } from "./support/fixtures";
import { renderApp } from "./support/render";
import { server } from "./support/server";

beforeEach(() => {
  // What's on loads the events once someone is signed in.
  server.use(
    http.get("/api/events", () => HttpResponse.json([])),
    http.get("/api/events/search", () => HttpResponse.json([])),
  );
});

/** Signs in through the form as Ada; the API accepts any password. */
async function signInThroughForm(user: ReturnType<typeof renderApp>["user"]) {
  server.use(http.post("/api/auth/login", () => HttpResponse.json(authResultFor(ada))));
  await user.type(screen.getByLabelText("Email"), "ada@example.com");
  await user.type(screen.getByLabelText("Password"), "correct-horse");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("the session", () => {
  it("sends a signed-out visitor to sign in, then on to the page they asked for", async () => {
    const { user } = renderApp("/events?category=SPORTS");

    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");

    await signInThroughForm(user);

    expect(await screen.findByRole("heading", { name: "What’s on" })).toBeInTheDocument();
    expect(window.location.pathname + window.location.search).toBe("/events?category=SPORTS");
  });

  it("keeps the user signed in after the page reloads", async () => {
    const { user, unmount } = renderApp("/");
    await signInThroughForm(user);
    await screen.findByRole("heading", { name: "What’s on" });

    unmount();
    // Only someone still signed in is taken from the sign-in screen to What's on.
    renderApp("/");

    expect(await screen.findByRole("heading", { name: "What’s on" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/events");
  });

  it.each(["/", "/register"])("takes a signed-in user from %s to What’s on", async (path) => {
    signInAs(ada);

    renderApp(path);

    expect(await screen.findByRole("heading", { name: "What’s on" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/events");
  });

  it("ends a session whose token has expired, and says so", () => {
    signInAs(ada, -60);

    renderApp("/events");

    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Your session has ended. Sign in again to continue.");
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
});
