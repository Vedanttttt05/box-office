import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { admin, anEvent, errorBody, signInAs, type EventJson } from "./support/fixtures";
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

let events: EventJson[];
/** The calls PUT /api/events/:id received. */
let updates: { id: string; body: unknown }[];

beforeEach(() => {
  events = [neon, summit];
  updates = [];
  server.use(
    http.get("/api/events", () => HttpResponse.json(events)),
    http.put("/api/events/:id", async ({ params, request }) => {
      const body = (await request.json()) as Partial<EventJson>;
      updates.push({ id: String(params.id), body });
      events = events.map((event) => (event.id === params.id ? { ...event, ...body } : event));
      return HttpResponse.json(events.find((event) => event.id === params.id));
    }),
  );
  signInAs(admin);
});

type User = ReturnType<typeof renderApp>["user"];

/** Opens the edit drawer from the actions of the event called `name`. */
async function openEdit(user: User, name: string) {
  await user.click(await screen.findByRole("button", { name: `Actions for ${name}` }));
  await user.click(await screen.findByRole("menuitem", { name: "Edit event" }));
  return within(await screen.findByRole("dialog", { name: "Edit event" }));
}

async function replace(user: User, field: HTMLElement, value: string) {
  await user.clear(field);
  await user.type(field, value);
}

describe("editing an event", () => {
  it("starts from the event as it is, without its seats", async () => {
    const { user } = renderApp("/admin");

    const drawer = await openEdit(user, "Product Summit");

    expect(drawer.getByLabelText("Name")).toHaveValue("Product Summit");
    expect(drawer.getByLabelText("Event code")).toHaveValue("SUMMIT-27");
    expect(drawer.getByRole("radio", { name: "Conference" })).toBeChecked();
    expect(drawer.getByLabelText("Venue")).toHaveValue("Riverside Convention Centre");
    expect(drawer.getByLabelText("Date")).toHaveValue("2027-04-02");
    expect(drawer.getByLabelText("Start time")).toHaveValue("04:30");
    expect(drawer.getByLabelText("Ticket price")).toHaveValue("4999.50");
    expect(drawer.queryByLabelText("Seats")).not.toBeInTheDocument();
  });

  it("saves only what changed", async () => {
    const { user } = renderApp("/admin");

    const drawer = await openEdit(user, "Neon Harbour Live");
    await replace(user, drawer.getByLabelText("Name"), "Neon Harbour Encore");
    await replace(user, drawer.getByLabelText("Ticket price"), "1500");
    await user.click(drawer.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Changes saved")).toBeInTheDocument();
    expect(updates).toEqual([{ id: "event-neon", body: { name: "Neon Harbour Encore", price: 1500 } }]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Events on sale" });
    expect(await within(table).findByText("Neon Harbour Encore")).toBeInTheDocument();
  });

  it("sends a new start as one time, and a new category", async () => {
    const { user } = renderApp("/admin");

    const drawer = await openEdit(user, "Neon Harbour Live");
    await replace(user, drawer.getByLabelText("Date"), "2027-03-21");
    await replace(user, drawer.getByLabelText("Start time"), "19:30");
    await user.click(drawer.getByRole("radio", { name: "Theatre" }));
    await user.click(drawer.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Changes saved")).toBeInTheDocument();
    expect(updates).toEqual([
      { id: "event-neon", body: { startsAt: "2027-03-21T19:30:00.000Z", category: "THEATRE" } },
    ]);
  });

  it("closes without saving when nothing changed", async () => {
    const { user } = renderApp("/admin");

    const drawer = await openEdit(user, "Neon Harbour Live");
    await user.click(drawer.getByRole("button", { name: "Save changes" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(updates).toEqual([]);
    expect(screen.queryByText("Changes saved")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actions for Neon Harbour Live" })).toHaveFocus();
  });

  it("checks the fields before saving", async () => {
    const { user } = renderApp("/admin");

    const drawer = await openEdit(user, "Neon Harbour Live");
    await user.clear(drawer.getByLabelText("Venue"));
    await user.click(drawer.getByRole("button", { name: "Save changes" }));

    expect(drawer.getByLabelText("Venue")).toHaveAccessibleDescription("Enter the venue");
    expect(drawer.getByLabelText("Venue")).toHaveFocus();
    expect(updates).toEqual([]);
  });

  it("points out a code another event already uses", async () => {
    server.use(
      http.put("/api/events/:id", () =>
        HttpResponse.json(errorBody("EVENT_CODE_TAKEN", "Event code is already in use"), { status: 409 }),
      ),
    );
    const { user } = renderApp("/admin");

    const drawer = await openEdit(user, "Neon Harbour Live");
    const code = drawer.getByLabelText("Event code");
    await replace(user, code, "summit-27");
    await user.click(drawer.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(code).toHaveAccessibleDescription("Another event already uses this code"));
    expect(code).toHaveFocus();
  });

  it("explains when the changes couldn’t be saved", async () => {
    server.use(
      http.put("/api/events/:id", () =>
        HttpResponse.json(errorBody("INTERNAL_ERROR", "Something went wrong"), { status: 500 }),
      ),
    );
    const { user } = renderApp("/admin");

    const drawer = await openEdit(user, "Neon Harbour Live");
    await replace(user, drawer.getByLabelText("Name"), "Neon Harbour Encore");
    await user.click(drawer.getByRole("button", { name: "Save changes" }));

    expect(await drawer.findByRole("alert")).toHaveTextContent(
      "The server couldn’t complete that request. Try again in a moment.",
    );
  });
});
