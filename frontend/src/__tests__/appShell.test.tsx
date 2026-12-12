import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { ada, admin, SESSION_KEY, signInAs } from "./support/fixtures";
import { renderApp } from "./support/render";
import { server } from "./support/server";

beforeEach(() => {
  server.use(
    http.get("/api/events", () => HttpResponse.json([])),
    http.get("/api/events/search", () => HttpResponse.json([])),
  );
});

const mainNav = () => screen.getByRole("navigation", { name: "Main" });

describe("the app shell", () => {
  it("offers What’s on and My tickets, marking the current page", () => {
    signInAs(ada);

    renderApp("/events");

    expect(screen.getByRole("link", { name: "Box Office" })).toHaveAttribute("href", "/events");
    expect(within(mainNav()).getByRole("link", { name: "What’s on" })).toHaveAttribute("aria-current", "page");
    expect(within(mainNav()).getByRole("link", { name: "My tickets" })).toHaveAttribute("href", "/tickets");
    expect(within(mainNav()).queryByRole("link", { name: "Admin" })).not.toBeInTheDocument();
  });

  it("offers Admin to admins", () => {
    signInAs(admin);

    renderApp("/events");

    expect(within(mainNav()).getByRole("link", { name: "Admin" })).toHaveAttribute("href", "/admin");
  });

  it("lets keyboard users skip to the page content", async () => {
    signInAs(ada);
    const { user } = renderApp("/events");

    await user.tab();

    const skipLink = screen.getByRole("link", { name: "Skip to content" });
    expect(skipLink).toHaveFocus();
    expect(skipLink).toHaveAttribute("href", "#content");
    expect(screen.getByRole("main")).toHaveAttribute("id", "content");
  });

  it("shows who is signed in", async () => {
    signInAs(ada);
    const { user } = renderApp("/events");

    await user.click(screen.getByRole("button", { name: "Ada Lovelace" }));

    expect(screen.getByRole("menu")).toHaveTextContent("ada@example.com");
  });

  it("signs out and returns to the sign-in screen", async () => {
    signInAs(ada);
    const { user } = renderApp("/events");

    await user.click(screen.getByRole("button", { name: "Ada Lovelace" }));
    await user.click(screen.getByRole("menuitem", { name: "Sign out" }));

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    // Signing out on purpose is not a session that ended by itself.
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
});
