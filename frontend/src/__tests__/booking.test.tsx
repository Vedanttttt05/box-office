import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { ada, anEvent, signInAs } from "./support/fixtures";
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

beforeEach(() => {
  server.use(http.get("/api/events", () => HttpResponse.json([neon, summit, derby])));
  signInAs(ada);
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
