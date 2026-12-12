import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { admin, anEvent, errorBody, signInAs, type EventJson } from "./support/fixtures";
import { renderApp } from "./support/render";
import { server } from "./support/server";

/** "Now" for every test here: mid-January 2027. */
const NOW = new Date("2027-01-15T12:00:00.000Z");

const monsoon = anEvent({
  id: "event-monsoon",
  code: "MONSOON-27",
  name: "Monsoon Jazz Nights",
  venue: "Blue Frog, Mumbai",
  category: "CONCERT",
  startsAt: "2027-05-01T19:30:00.000Z",
  price: 1499.5,
  seatsAvailable: 250,
});

let events: EventJson[];
/** The bodies POST /api/events was called with. */
let posted: unknown[];

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"], shouldAdvanceTime: true });
  events = [anEvent()];
  posted = [];
  server.use(
    http.get("/api/events", () => HttpResponse.json(events)),
    http.post("/api/events", async ({ request }) => {
      posted.push(await request.json());
      events = [...events, monsoon];
      return HttpResponse.json(monsoon, { status: 201 });
    }),
  );
  signInAs(admin);
});

afterEach(() => {
  vi.useRealTimers();
});

type User = ReturnType<typeof renderApp>["user"];
type Drawer = ReturnType<typeof within>;

async function openNewEvent(user: User): Promise<Drawer> {
  await user.click(await screen.findByRole("button", { name: "New event" }));
  return within(await screen.findByRole("dialog", { name: "New event" }));
}

/** Fills in the whole form with Monsoon Jazz Nights, except for any value overridden ("" leaves a field empty). */
async function fillIn(user: User, drawer: Drawer, overrides: Partial<Record<string, string>> = {}) {
  const values = {
    Name: "Monsoon Jazz Nights",
    "Event code": "monsoon-27",
    Venue: "Blue Frog, Mumbai",
    Date: "2027-05-01",
    "Start time": "19:30",
    "Ticket price": "1499.50",
    Seats: "250",
    ...overrides,
  };
  for (const [label, value] of Object.entries(values)) {
    if (value) {
      await user.type(drawer.getByLabelText(label), value);
    }
  }
  await user.click(drawer.getByRole("radio", { name: overrides.Category ?? "Concert" }));
}

describe("creating an event", () => {
  it("creates the event, which then shows on sale", async () => {
    const { user } = renderApp("/admin");

    const drawer = await openNewEvent(user);
    await fillIn(user, drawer);
    await user.click(drawer.getByRole("button", { name: "Create event" }));

    expect(await screen.findByText("Event created")).toBeInTheDocument();
    expect(posted).toEqual([
      {
        name: "Monsoon Jazz Nights",
        code: "MONSOON-27",
        category: "CONCERT",
        venue: "Blue Frog, Mumbai",
        startsAt: "2027-05-01T19:30:00.000Z",
        price: 1499.5,
        seatsAvailable: 250,
      },
    ]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Events on sale" });
    expect(await within(table).findByText("Monsoon Jazz Nights")).toBeInTheDocument();
  });

  it("says what each field needs, without sending anything", async () => {
    const { user } = renderApp("/admin");

    const drawer = await openNewEvent(user);
    await user.click(drawer.getByRole("button", { name: "Create event" }));

    expect(drawer.getByLabelText("Name")).toHaveAccessibleDescription("Enter the event’s name");
    expect(drawer.getByLabelText("Name")).toHaveFocus();
    expect(drawer.getByLabelText("Event code")).toHaveAccessibleDescription("Enter a code for the event");
    expect(drawer.getByRole("radiogroup", { name: "Category" })).toHaveAccessibleDescription("Choose a category");
    expect(drawer.getByLabelText("Venue")).toHaveAccessibleDescription("Enter the venue");
    expect(drawer.getByLabelText("Date")).toHaveAccessibleDescription("Choose the date");
    expect(drawer.getByLabelText("Start time")).toHaveAccessibleDescription("Choose the start time");
    expect(drawer.getByLabelText("Ticket price")).toHaveAccessibleDescription("Enter a ticket price, or 0 if it’s free");
    expect(drawer.getByLabelText("Seats")).toHaveAccessibleDescription("Enter how many seats are on sale");
    expect(posted).toEqual([]);
  });

  it("refuses a price finer than paise and a part of a seat", async () => {
    const { user } = renderApp("/admin");

    const drawer = await openNewEvent(user);
    await fillIn(user, drawer, { "Ticket price": "12.345", Seats: "2.5" });
    await user.click(drawer.getByRole("button", { name: "Create event" }));

    expect(drawer.getByLabelText("Ticket price")).toHaveAccessibleDescription("Enter an amount like 1200 or 1499.50");
    expect(drawer.getByLabelText("Ticket price")).toHaveFocus();
    expect(drawer.getByLabelText("Seats")).toHaveAccessibleDescription("Enter a whole number of seats, at least 1");
    expect(posted).toEqual([]);
  });

  it("refuses a start that has already passed", async () => {
    const { user } = renderApp("/admin");

    const drawer = await openNewEvent(user);
    await fillIn(user, drawer, { Date: "2027-01-10" });
    await user.click(drawer.getByRole("button", { name: "Create event" }));

    expect(drawer.getByLabelText("Date")).toHaveAccessibleDescription("Choose a date and time in the future");
    expect(drawer.getByLabelText("Date")).toHaveFocus();
    expect(posted).toEqual([]);
  });

  it("points out a code another event already uses", async () => {
    server.use(
      http.post("/api/events", () =>
        HttpResponse.json(errorBody("EVENT_CODE_TAKEN", "Event code is already in use"), { status: 409 }),
      ),
    );
    const { user } = renderApp("/admin");

    const drawer = await openNewEvent(user);
    await fillIn(user, drawer, { "Event code": "neon-27" });
    await user.click(drawer.getByRole("button", { name: "Create event" }));

    const code = drawer.getByLabelText("Event code");
    await waitFor(() => expect(code).toHaveAccessibleDescription("Another event already uses this code"));
    expect(code).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "New event" })).toBeInTheDocument();
  });

  it("explains when the event couldn’t be created", async () => {
    server.use(
      http.post("/api/events", () =>
        HttpResponse.json(errorBody("INTERNAL_ERROR", "Something went wrong"), { status: 500 }),
      ),
    );
    const { user } = renderApp("/admin");

    const drawer = await openNewEvent(user);
    await fillIn(user, drawer);
    await user.click(drawer.getByRole("button", { name: "Create event" }));

    expect(await drawer.findByRole("alert")).toHaveTextContent(
      "The server couldn’t complete that request. Try again in a moment.",
    );
    expect(drawer.getByRole("button", { name: "Create event" })).toBeEnabled();
  });

  it("closes without creating anything when cancelled", async () => {
    const { user } = renderApp("/admin");

    const drawer = await openNewEvent(user);
    await user.type(drawer.getByLabelText("Name"), "Half-finished");
    await user.click(drawer.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New event" })).toHaveFocus();
    expect(posted).toEqual([]);
  });
});
