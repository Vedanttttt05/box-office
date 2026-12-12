import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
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
const derby = anEvent({
  id: "event-derby",
  code: "DERBY-27",
  name: "City Derby",
  venue: "Northfield Stadium",
  category: "SPORTS",
  startsAt: "2027-04-10T13:00:00.000Z",
  price: 800,
  seatsAvailable: 0,
});

const eventRows = () => within(screen.getByRole("list", { name: "Upcoming events" })).getAllByRole("listitem");

describe("What’s on", () => {
  it("lists the upcoming events with their date, venue, category, price and seats left", async () => {
    let authorization: string | null = null;
    server.use(
      http.get("/api/events", ({ request }) => {
        authorization = request.headers.get("authorization");
        return HttpResponse.json([neon, summit, derby]);
      }),
    );
    const token = signInAs(ada);

    renderApp("/events");

    expect(await screen.findByText("3 events")).toBeInTheDocument();
    const [first, second, third] = eventRows();
    expect(within(first).getByRole("link", { name: "Neon Harbour Live" })).toHaveAttribute("href", "/events/event-neon");
    for (const text of ["14", "Mar 2027", "Sun", "2:00 pm", "Harbour Arena", "Concert", "₹1,200", "312 seats left"]) {
      expect(within(first).getByText(text)).toBeInTheDocument();
    }
    expect(within(second).getByText("₹4,999.50")).toBeInTheDocument();
    expect(within(second).getByText("Only 6 seats left")).toBeInTheDocument();
    expect(within(third).getByText("Sold out")).toBeInTheDocument();
    expect(authorization).toBe(`Bearer ${token}`);
  });

  it("says when the events are still loading", async () => {
    let answer!: () => void;
    const answered = new Promise<void>((resolve) => (answer = resolve));
    server.use(
      http.get("/api/events", async () => {
        await answered;
        return HttpResponse.json([neon]);
      }),
    );
    signInAs(ada);

    renderApp("/events");

    expect(await screen.findByRole("status")).toHaveTextContent("Loading events…");
    answer();
    expect(await screen.findByRole("link", { name: "Neon Harbour Live" })).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("says when nothing is on sale", async () => {
    server.use(http.get("/api/events", () => HttpResponse.json([])));
    signInAs(ada);

    renderApp("/events");

    expect(await screen.findByRole("heading", { name: "Nothing on sale yet" })).toBeInTheDocument();
    expect(screen.getByText("New events appear here as soon as they’re announced.")).toBeInTheDocument();
  });

  it("explains a failure and loads the events on a second try", async () => {
    let calls = 0;
    server.use(
      http.get("/api/events", () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json(errorBody("INTERNAL_ERROR", "Something went wrong"), { status: 500 })
          : HttpResponse.json([neon]);
      }),
    );
    signInAs(ada);
    const { user } = renderApp("/events");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("The events couldn’t be loaded.");
    expect(alert).toHaveTextContent("The server couldn’t complete that request. Try again in a moment.");

    await user.click(within(alert).getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("link", { name: "Neon Harbour Live" })).toBeInTheDocument();
  });

  it("ends the session when the server no longer accepts the token", async () => {
    server.use(
      http.get("/api/events", () =>
        HttpResponse.json(errorBody("INVALID_TOKEN", "Invalid or expired token"), { status: 401 }),
      ),
    );
    signInAs(ada);

    renderApp("/events");

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Your session has ended. Sign in again to continue.");
  });
});
