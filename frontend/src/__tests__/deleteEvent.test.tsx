import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { admin, anEvent, errorBody, signInAs, type EventJson } from "./support/fixtures";
import { renderApp } from "./support/render";
import { server } from "./support/server";

const summit = anEvent({
  id: "event-summit",
  code: "SUMMIT-27",
  name: "Product Summit",
  category: "CONFERENCE",
  startsAt: "2027-04-02T04:30:00.000Z",
});

let events: EventJson[];
/** The ids DELETE /api/events/:id was called with. */
let deleted: string[];

beforeEach(() => {
  events = [anEvent(), summit];
  deleted = [];
  server.use(
    http.get("/api/events", () => HttpResponse.json(events)),
    http.delete("/api/events/:id", ({ params }) => {
      deleted.push(String(params.id));
      events = events.filter((event) => event.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  signInAs(admin);
});

type User = ReturnType<typeof renderApp>["user"];

/** Opens Delete event from the actions of the event called `name`. */
async function openDelete(user: User, name: string) {
  await user.click(await screen.findByRole("button", { name: `Actions for ${name}` }));
  await user.click(await screen.findByRole("menuitem", { name: "Delete event" }));
  return within(await screen.findByRole("alertdialog", { name: "Delete this event?" }));
}

const table = () => screen.getByRole("table", { name: "Events on sale" });

describe("deleting an event", () => {
  it("asks first, then deletes the event and takes it off the table", async () => {
    const { user } = renderApp("/admin");

    const dialog = await openDelete(user, "Neon Harbour Live");
    expect(
      dialog.getByText(
        "Neon Harbour Live on Sunday 14 March 2027 will be taken off sale and removed. This can’t be undone.",
      ),
    ).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Delete event" }));

    expect(await screen.findByText("Event deleted")).toBeInTheDocument();
    expect(deleted).toEqual(["event-neon"]);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    await waitForRowToGo("Neon Harbour Live");
    expect(within(table()).getByText("Product Summit")).toBeInTheDocument();
  });

  it("keeps the event when the admin changes their mind", async () => {
    const { user } = renderApp("/admin");

    const dialog = await openDelete(user, "Neon Harbour Live");
    await user.click(dialog.getByRole("button", { name: "Keep event" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(deleted).toEqual([]);
    expect(screen.getByRole("button", { name: "Actions for Neon Harbour Live" })).toHaveFocus();
  });

  it("explains that an event with bookings can’t be deleted", async () => {
    server.use(
      http.delete("/api/events/:id", () =>
        HttpResponse.json(
          errorBody("EVENT_HAS_CONFIRMED_BOOKINGS", "Event has confirmed bookings and cannot be deleted"),
          { status: 409 },
        ),
      ),
    );
    const { user } = renderApp("/admin");

    const dialog = await openDelete(user, "Neon Harbour Live");
    await user.click(dialog.getByRole("button", { name: "Delete event" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "People have booked tickets for this event, so it can’t be deleted.",
    );
    expect(dialog.queryByRole("button", { name: "Delete event" })).not.toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(within(table()).getByText("Neon Harbour Live")).toBeInTheDocument();
  });

  it("lets the admin try again when deleting fails for another reason", async () => {
    server.use(
      http.delete("/api/events/:id", () =>
        HttpResponse.json(errorBody("INTERNAL_ERROR", "Something went wrong"), { status: 500 }),
      ),
    );
    const { user } = renderApp("/admin");

    const dialog = await openDelete(user, "Neon Harbour Live");
    await user.click(dialog.getByRole("button", { name: "Delete event" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "The server couldn’t complete that request. Try again in a moment.",
    );
    expect(dialog.getByRole("button", { name: "Delete event" })).toBeEnabled();
  });
});

async function waitForRowToGo(name: string) {
  await expect.poll(() => within(table()).queryByText(name)).toBeNull();
}
