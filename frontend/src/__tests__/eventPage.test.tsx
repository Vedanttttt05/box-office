import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { ada, anEvent, errorBody, signInAs } from "./support/fixtures";
import { renderApp } from "./support/render";
import { server } from "./support/server";

const neon = anEvent();
const summit = anEvent({
  id: "event-summit",
  code: "SUMMIT-27",
  name: "Product Summit",
  venue: "Riverside Convention Centre",
  category: "CONFERENCE",
  startsAt: "2027-04-02T04:30:00.000Z",
  price: 4999.5,
  seatsAvailable: 6,
});

beforeEach(() => {
  server.use(http.get("/api/events", () => HttpResponse.json([neon, summit])));
  signInAs(ada);
});

describe("an event’s page", () => {
  it("shows the event’s details", async () => {
    renderApp("/events/event-neon");

    expect(await screen.findByRole("heading", { level: 1, name: "Neon Harbour Live" })).toBeInTheDocument();
    expect(screen.getByText("Concert")).toBeInTheDocument();
    const details = within(screen.getByRole("region", { name: "Event details" }));
    expect(details.getByText("Sunday 14 March 2027")).toBeInTheDocument();
    expect(details.getByText("2:00 pm")).toBeInTheDocument();
    expect(details.getByText("Harbour Arena")).toBeInTheDocument();
    expect(details.getByText("₹1,200")).toBeInTheDocument();
    expect(details.getByText("312 seats left")).toBeInTheDocument();
    expect(details.getByText("NEON-27")).toBeInTheDocument();
  });

  it("opens from What’s on and goes back to the same list", async () => {
    server.use(http.get("/api/events/search", () => HttpResponse.json([neon])));
    const { user } = renderApp("/events?name=neon");

    await user.click(await screen.findByRole("link", { name: "Neon Harbour Live" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Neon Harbour Live" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/events/event-neon");

    await user.click(screen.getByRole("link", { name: "Back to What’s on" }));

    expect(await screen.findByRole("heading", { level: 1, name: "What’s on" })).toBeInTheDocument();
    expect(window.location.pathname + window.location.search).toBe("/events?name=neon");
    expect(screen.getByRole("searchbox", { name: "Search events by name" })).toHaveValue("neon");
  });

  it("says when the event is no longer on sale", async () => {
    const { user } = renderApp("/events/event-gone");

    expect(await screen.findByRole("heading", { name: "This event is no longer on sale" })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "See what’s on" }));

    expect(await screen.findByRole("heading", { level: 1, name: "What’s on" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/events");
  });

  it("shows that the event is loading", async () => {
    renderApp("/events/event-neon");

    expect(screen.getByRole("status")).toHaveTextContent("Loading event…");
    expect(await screen.findByRole("heading", { level: 1, name: "Neon Harbour Live" })).toBeInTheDocument();
  });

  it("explains when the event can’t be loaded, and tries again", async () => {
    let attempts = 0;
    server.use(
      http.get("/api/events", () => {
        attempts += 1;
        return attempts === 1
          ? HttpResponse.json(errorBody("INTERNAL_ERROR", "Something went wrong"), { status: 500 })
          : HttpResponse.json([neon]);
      }),
    );
    const { user } = renderApp("/events/event-neon");

    expect(await screen.findByRole("alert")).toHaveTextContent("The event couldn’t be loaded.");
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Neon Harbour Live" })).toBeInTheDocument();
  });
});
