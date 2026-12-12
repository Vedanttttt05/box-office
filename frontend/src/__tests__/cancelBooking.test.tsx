import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ada, aMyBooking, errorBody, signInAs, type MyBookingJson } from "./support/fixtures";
import { renderApp } from "./support/render";
import { server } from "./support/server";

/** "Now" for every test here: mid-January 2027, before Neon Harbour Live (14 March). */
const NOW = new Date("2027-01-15T12:00:00.000Z");

let bookings: MyBookingJson[];
/** The ids POST /api/bookings/:id/cancel was called with. */
let cancelled: string[];

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"], shouldAdvanceTime: true });
  bookings = [aMyBooking()];
  cancelled = [];
  server.use(
    http.get("/api/bookings/me", () => HttpResponse.json(bookings)),
    http.post("/api/bookings/:id/cancel", ({ params }) => {
      const id = String(params.id);
      cancelled.push(id);
      bookings = bookings.map((booking) => (booking.id === id ? { ...booking, status: "CANCELLED" } : booking));
      return HttpResponse.json({ id, status: "CANCELLED" });
    }),
  );
  signInAs(ada);
});

afterEach(() => {
  vi.useRealTimers();
});

/** Opens the cancel dialog for the only upcoming ticket. */
async function openCancelDialog(user: ReturnType<typeof renderApp>["user"]) {
  const ticket = within(await screen.findByRole("listitem"));
  await user.click(ticket.getByRole("button", { name: "Cancel booking" }));
  return within(await screen.findByRole("alertdialog", { name: "Cancel this booking?" }));
}

describe("cancelling a booking", () => {
  it("asks first, then cancels and moves the booking to Cancelled", async () => {
    const { user } = renderApp("/tickets");

    const dialog = await openCancelDialog(user);
    expect(
      dialog.getByText(
        "Your 2 tickets for Neon Harbour Live on Sunday 14 March 2027 will be cancelled, and the seats offered to others. This can’t be undone.",
      ),
    ).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Cancel booking" }));

    expect(await screen.findByText("Booking cancelled")).toBeInTheDocument();
    expect(cancelled).toEqual(["b7c1d2e3-4f50-4a6b-8c9d-0e1f2a3b4c5d"]);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "No upcoming tickets" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Cancelled 1" })).toBeInTheDocument();
  });

  it("keeps the booking when the user keeps their tickets", async () => {
    const { user } = renderApp("/tickets");

    const dialog = await openCancelDialog(user);
    await user.click(dialog.getByRole("button", { name: "Keep tickets" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(cancelled).toEqual([]);
    expect(screen.getByRole("button", { name: "Cancel booking" })).toHaveFocus();
  });

  it("shows that it’s cancelling", async () => {
    let release!: () => void;
    server.use(
      http.post("/api/bookings/:id/cancel", async ({ params }) => {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return HttpResponse.json({ id: params.id, status: "CANCELLED" });
      }),
    );
    const { user } = renderApp("/tickets");

    const dialog = await openCancelDialog(user);
    await user.click(dialog.getByRole("button", { name: "Cancel booking" }));

    expect(await dialog.findByRole("button", { name: "Cancelling…" })).toBeDisabled();
    release();
    expect(await screen.findByText("Booking cancelled")).toBeInTheDocument();
  });

  it("offers no cancelling for past or cancelled bookings", async () => {
    bookings = [
      aMyBooking({ id: "c2d3e4f5-5061-4b7c-9d0e-1f2a3b4c5d6e", event: { startsAt: "2026-12-20T14:30:00.000Z" } }),
      aMyBooking({ id: "d3e4f506-6172-4c8d-8e1f-2a3b4c5d6e7f", status: "CANCELLED" }),
    ];
    const { user } = renderApp("/tickets?tab=past");

    expect(await screen.findByRole("listitem")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel booking" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Cancelled 1" }));
    expect(await screen.findByRole("listitem")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel booking" })).not.toBeInTheDocument();
  });

  it("explains when the event has already started", async () => {
    server.use(
      http.post("/api/bookings/:id/cancel", () =>
        HttpResponse.json(errorBody("EVENT_ALREADY_STARTED", "Event has already started"), { status: 409 }),
      ),
    );
    const { user } = renderApp("/tickets");

    const dialog = await openCancelDialog(user);
    await user.click(dialog.getByRole("button", { name: "Cancel booking" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "This event has already started, so the booking can’t be cancelled.",
    );
    expect(dialog.queryByRole("button", { name: "Cancel booking" })).not.toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("explains when the booking was already cancelled", async () => {
    server.use(
      http.post("/api/bookings/:id/cancel", () => {
        bookings = bookings.map((booking) => ({ ...booking, status: "CANCELLED" }));
        return HttpResponse.json(errorBody("BOOKING_ALREADY_CANCELLED", "Booking is already cancelled"), {
          status: 409,
        });
      }),
    );
    const { user } = renderApp("/tickets");

    const dialog = await openCancelDialog(user);
    await user.click(dialog.getByRole("button", { name: "Cancel booking" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent("This booking has already been cancelled.");
    await user.click(dialog.getByRole("button", { name: "Close" }));
    expect(await screen.findByRole("tab", { name: "Cancelled 1" })).toBeInTheDocument();
  });
});
