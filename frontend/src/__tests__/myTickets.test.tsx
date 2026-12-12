import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  aBooking,
  ada,
  admin,
  aMyBooking,
  anEvent,
  authResultFor,
  errorBody,
  signInAs,
  type MyBookingJson,
} from "./support/fixtures";
import { renderApp } from "./support/render";
import { server } from "./support/server";

/** "Now" for every test here: mid-January 2027. */
const NOW = new Date("2027-01-15T12:00:00.000Z");

const neonBooking = aMyBooking();
const summitBooking = aMyBooking({
  id: "c2d3e4f5-5061-4b7c-9d0e-1f2a3b4c5d6e",
  tickets: 1,
  totalPrice: 4999.5,
  event: {
    id: "event-summit",
    code: "SUMMIT-27",
    name: "Product Summit",
    venue: "Riverside Convention Centre",
    category: "CONFERENCE",
    startsAt: "2027-02-02T04:30:00.000Z",
  },
});
const galaBooking = aMyBooking({
  id: "d3e4f506-6172-4c8d-8e1f-2a3b4c5d6e7f",
  event: { id: "event-gala", code: "GALA-26", name: "Winter Gala", category: "THEATRE", startsAt: "2026-12-20T14:30:00.000Z" },
});
const fairBooking = aMyBooking({
  id: "e4f50617-7283-4d9e-9f2a-3b4c5d6e7f80",
  status: "CANCELLED",
  event: { id: "event-fair", code: "FAIR-27", name: "Spring Fair", category: "SPORTS", startsAt: "2027-04-01T05:00:00.000Z" },
});

/** What GET /api/bookings/me answers with. */
let bookings: MyBookingJson[];

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"], shouldAdvanceTime: true });
  bookings = [];
  server.use(http.get("/api/bookings/me", () => HttpResponse.json(bookings)));
  signInAs(ada);
});

afterEach(() => {
  vi.useRealTimers();
});

/** The event names on the tickets in the open tab, in order. */
const ticketNames = () =>
  within(screen.getByRole("tabpanel"))
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);

describe("my tickets", () => {
  it("sorts bookings into upcoming, past and cancelled", async () => {
    bookings = [neonBooking, summitBooking, galaBooking, fairBooking];
    const { user } = renderApp("/tickets");

    expect(await screen.findByRole("tab", { name: "Upcoming 2", selected: true })).toBeInTheDocument();
    expect(ticketNames()).toEqual(["Product Summit", "Neon Harbour Live"]);

    await user.click(screen.getByRole("tab", { name: "Past 1" }));
    expect(ticketNames()).toEqual(["Winter Gala"]);

    await user.click(screen.getByRole("tab", { name: "Cancelled 1" }));
    expect(ticketNames()).toEqual(["Spring Fair"]);
    expect(within(screen.getByRole("tabpanel")).getByText("Cancelled")).toBeInTheDocument();
  });

  it("shows what each ticket admits, what it cost and its reference", async () => {
    bookings = [neonBooking];
    renderApp("/tickets");

    const ticket = within(await screen.findByRole("listitem"));
    const detail = (term: string) => ticket.getByText(term).nextElementSibling;

    expect(ticket.getByRole("heading", { level: 2, name: "Neon Harbour Live" })).toBeInTheDocument();
    expect(detail("Date")).toHaveTextContent("Sun 14 Mar 2027");
    expect(detail("Time")).toHaveTextContent("2:00 pm");
    expect(detail("Venue")).toHaveTextContent("Harbour Arena");
    expect(detail("Admits")).toHaveTextContent("2");
    expect(detail("Total")).toHaveTextContent("₹2,400");
    expect(ticket.getByText("B7C1D2E3")).toBeInTheDocument();
    expect(ticket.getByText("Booked 13 Dec 2026")).toBeInTheDocument();
  });

  it("opens the tab named in the address, and keeps the chosen one there", async () => {
    bookings = [neonBooking, galaBooking, fairBooking];
    const { user } = renderApp("/tickets?tab=cancelled");

    expect(await screen.findByRole("tab", { name: "Cancelled 1", selected: true })).toBeInTheDocument();
    expect(ticketNames()).toEqual(["Spring Fair"]);

    await user.click(screen.getByRole("tab", { name: "Past 1" }));
    expect(window.location.search).toBe("?tab=past");

    await user.click(screen.getByRole("tab", { name: "Upcoming 1" }));
    expect(window.location.search).toBe("");
  });

  it("says when a tab has nothing in it", async () => {
    const { user } = renderApp("/tickets");

    expect(await screen.findByRole("heading", { name: "No upcoming tickets" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See what’s on" })).toHaveAttribute("href", "/events");

    await user.click(screen.getByRole("tab", { name: "Past" }));
    expect(screen.getByRole("heading", { name: "No past tickets" })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Cancelled" }));
    expect(screen.getByRole("heading", { name: "No cancelled bookings" })).toBeInTheDocument();
  });

  it("shows that the tickets are loading", async () => {
    bookings = [neonBooking];
    renderApp("/tickets");

    expect(screen.getByRole("status")).toHaveTextContent("Loading your tickets…");
    expect(await screen.findByRole("heading", { level: 2, name: "Neon Harbour Live" })).toBeInTheDocument();
  });

  it("explains when the tickets can’t be loaded, and tries again", async () => {
    let attempts = 0;
    server.use(
      http.get("/api/bookings/me", () => {
        attempts += 1;
        return attempts === 1
          ? HttpResponse.json(errorBody("INTERNAL_ERROR", "Something went wrong"), { status: 500 })
          : HttpResponse.json([neonBooking]);
      }),
    );
    const { user } = renderApp("/tickets");

    expect(await screen.findByRole("alert")).toHaveTextContent("Your tickets couldn’t be loaded.");
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { level: 2, name: "Neon Harbour Live" })).toBeInTheDocument();
  });

  it("lists a booking made a moment ago", async () => {
    server.use(
      http.get("/api/events", () => HttpResponse.json([anEvent()])),
      http.post("/api/events/event-neon/book", () => {
        bookings = [aMyBooking({ tickets: 1, totalPrice: 1200 })];
        return HttpResponse.json(aBooking(), { status: 201 });
      }),
    );
    const { user } = renderApp("/tickets");
    expect(await screen.findByRole("heading", { name: "No upcoming tickets" })).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "See what’s on" }));
    await user.click(await screen.findByRole("link", { name: "Neon Harbour Live" }));
    await user.click(await screen.findByRole("button", { name: "Book tickets" }));
    await user.click(await screen.findByRole("link", { name: "View my tickets" }));

    expect(await screen.findByRole("heading", { level: 2, name: "Neon Harbour Live" })).toBeInTheDocument();
  });

  it("shows the next account only its own tickets", async () => {
    const userOf = (request: Request) => {
      const token = request.headers.get("Authorization")?.split(" ")[1] ?? "";
      const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(payload)).sub;
    };
    server.use(
      http.get("/api/bookings/me", ({ request }) =>
        HttpResponse.json(userOf(request) === admin.id ? [summitBooking] : [neonBooking]),
      ),
      http.post("/api/auth/login", () => HttpResponse.json(authResultFor(admin))),
    );
    const { user } = renderApp("/tickets");
    expect(await screen.findByRole("heading", { level: 2, name: "Neon Harbour Live" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ada Lovelace" }));
    await user.click(await screen.findByRole("menuitem", { name: "Sign out" }));
    await user.type(await screen.findByLabelText("Email"), admin.email);
    await user.type(screen.getByLabelText("Password"), "correct horse");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("heading", { level: 2, name: "Product Summit" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: "Neon Harbour Live" })).not.toBeInTheDocument();
  });
});
