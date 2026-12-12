import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { aBooking, ada, anEvent, errorBody, signInAs } from "./support/fixtures";
import { renderApp } from "./support/render";
import { server } from "./support/server";

const neon = anEvent();
const summit = anEvent({
  id: "event-summit",
  code: "SUMMIT-27",
  name: "Product Summit",
  category: "CONFERENCE",
  price: 4999.5,
  seatsAvailable: 6,
});
const derby = anEvent({ id: "event-derby", code: "DERBY-27", name: "City Derby", category: "SPORTS", seatsAvailable: 0 });

let token: string;

beforeEach(() => {
  server.use(http.get("/api/events", () => HttpResponse.json([neon, summit, derby])));
  token = signInAs(ada);
});

/** The booking form of an event's page, once the event has loaded. */
async function bookingForm() {
  return within(await screen.findByRole("form", { name: "Book tickets" }));
}

describe("choosing how many tickets to book", () => {
  it("starts at one ticket, totalled", async () => {
    renderApp("/events/event-neon");

    const booking = await bookingForm();

    expect(booking.getByRole("spinbutton", { name: "Tickets" })).toHaveValue(1);
    expect(booking.getByRole("status", { name: "Total" })).toHaveTextContent("₹1,200");
    expect(booking.getByRole("button", { name: "Remove a ticket" })).toBeDisabled();
  });

  it("adds and removes tickets, keeping the total up to date", async () => {
    const { user } = renderApp("/events/event-neon");
    const booking = await bookingForm();

    await user.click(booking.getByRole("button", { name: "Add a ticket" }));
    await user.click(booking.getByRole("button", { name: "Add a ticket" }));

    expect(booking.getByRole("spinbutton", { name: "Tickets" })).toHaveValue(3);
    expect(booking.getByRole("status", { name: "Total" })).toHaveTextContent("₹3,600");

    await user.click(booking.getByRole("button", { name: "Remove a ticket" }));

    expect(booking.getByRole("spinbutton", { name: "Tickets" })).toHaveValue(2);
    expect(booking.getByRole("status", { name: "Total" })).toHaveTextContent("₹2,400");
  });

  it("takes a typed number, up to the seats left", async () => {
    const { user } = renderApp("/events/event-summit");
    const booking = await bookingForm();
    const tickets = booking.getByRole("spinbutton", { name: "Tickets" });

    await user.clear(tickets);
    await user.type(tickets, "9");

    expect(tickets).toHaveValue(6);
    expect(booking.getByText("That’s all 6 seats left.")).toBeInTheDocument();
    expect(booking.getByRole("button", { name: "Add a ticket" })).toBeDisabled();
    expect(booking.getByRole("status", { name: "Total" })).toHaveTextContent("₹29,997");
  });

  it("goes back to one ticket when the box is left empty", async () => {
    const { user } = renderApp("/events/event-neon");
    const booking = await bookingForm();
    const tickets = booking.getByRole("spinbutton", { name: "Tickets" });

    await user.clear(tickets);
    await user.tab();

    expect(tickets).toHaveValue(1);
  });

  it("says when an event is sold out, with nothing to book", async () => {
    renderApp("/events/event-derby");

    expect(await screen.findByRole("heading", { name: "Sold out" })).toBeInTheDocument();
    expect(screen.getByText("Every seat has been booked.")).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Book tickets" })).not.toBeInTheDocument();
  });
});

describe("booking tickets", () => {
  /** GET /api/events lists neon with 312 seats; booking takes from them, or fails with `fails`. */
  function venue(fails?: { status: number; code: string; message: string; seatsAfter?: number }) {
    const seats = { left: 312 };
    server.use(
      http.get("/api/events", () => HttpResponse.json([anEvent({ seatsAvailable: seats.left })])),
      http.post("/api/events/event-neon/book", async ({ request }) => {
        if (fails) {
          seats.left = fails.seatsAfter ?? seats.left;
          return HttpResponse.json(errorBody(fails.code, fails.message), { status: fails.status });
        }
        const { tickets } = (await request.json()) as { tickets: number };
        seats.left -= tickets;
        return HttpResponse.json(aBooking({ tickets, totalPrice: 1200 * tickets }), { status: 201 });
      }),
    );
  }

  it("books the chosen tickets and confirms them", async () => {
    let body: unknown;
    let authorization: string | null = null;
    server.use(
      http.post("/api/events/event-neon/book", async ({ request }) => {
        body = await request.json();
        authorization = request.headers.get("Authorization");
        return HttpResponse.json(aBooking({ tickets: 2, totalPrice: 2400 }), { status: 201 });
      }),
    );
    const { user } = renderApp("/events/event-neon");
    const booking = await bookingForm();

    await user.click(booking.getByRole("button", { name: "Add a ticket" }));
    await user.click(booking.getByRole("button", { name: "Book tickets" }));

    expect(await screen.findByRole("heading", { name: "Tickets booked" })).toHaveFocus();
    expect(body).toEqual({ tickets: 2 });
    expect(authorization).toBe(`Bearer ${token}`);
    expect(screen.getByText("Your 2 tickets are saved in My tickets.")).toBeInTheDocument();
    expect(screen.getByText("B7C1D2E3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View my tickets" })).toHaveAttribute("href", "/tickets");
  });

  it("shows that it’s booking, and can’t be sent twice", async () => {
    let release!: () => void;
    server.use(
      http.post("/api/events/event-neon/book", async () => {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return HttpResponse.json(aBooking(), { status: 201 });
      }),
    );
    const { user } = renderApp("/events/event-neon");
    const booking = await bookingForm();

    await user.click(booking.getByRole("button", { name: "Book tickets" }));

    expect(await booking.findByRole("button", { name: "Booking…" })).toBeDisabled();
    release();
    expect(await screen.findByRole("heading", { name: "Tickets booked" })).toBeInTheDocument();
    expect(screen.getByText("Your ticket is saved in My tickets.")).toBeInTheDocument();
  });

  it("shows fewer seats left once booked, and can book more", async () => {
    venue();
    const { user } = renderApp("/events/event-neon");
    await user.click((await bookingForm()).getByRole("button", { name: "Book tickets" }));
    await screen.findByRole("heading", { name: "Tickets booked" });

    const details = within(screen.getByRole("region", { name: "Event details" }));
    expect(await details.findByText("311 seats left")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Book more tickets" }));

    expect((await bookingForm()).getByRole("spinbutton", { name: "Tickets" })).toHaveValue(1);
  });

  it("explains when too few seats are left, and shows how many there are now", async () => {
    venue({ status: 409, code: "NOT_ENOUGH_SEATS", message: "Not enough seats available", seatsAfter: 1 });
    const { user } = renderApp("/events/event-neon");
    const booking = await bookingForm();

    await user.click(booking.getByRole("button", { name: "Add a ticket" }));
    await user.click(booking.getByRole("button", { name: "Book tickets" }));

    expect(await booking.findByRole("alert")).toHaveTextContent(
      "Not enough seats are left for that many tickets. Check how many are left and try again.",
    );
    const details = within(screen.getByRole("region", { name: "Event details" }));
    expect(await details.findByText("Only 1 seat left")).toBeInTheDocument();
    expect(booking.getByRole("spinbutton", { name: "Tickets" })).toHaveValue(1);
  });

  it("explains when the event has already started", async () => {
    venue({ status: 409, code: "EVENT_ALREADY_STARTED", message: "Event has already started" });
    const { user } = renderApp("/events/event-neon");
    const booking = await bookingForm();

    await user.click(booking.getByRole("button", { name: "Book tickets" }));

    expect(await booking.findByRole("alert")).toHaveTextContent(
      "This event has already started, so tickets can’t be booked.",
    );
  });

  it("explains when the event is no longer on sale", async () => {
    venue({ status: 404, code: "EVENT_NOT_FOUND", message: "Event not found" });
    const { user } = renderApp("/events/event-neon");
    const booking = await bookingForm();

    await user.click(booking.getByRole("button", { name: "Book tickets" }));

    expect(await booking.findByRole("alert")).toHaveTextContent("This event is no longer on sale.");
  });
});
