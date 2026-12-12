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
  venue: "Riverside Convention Centre",
  category: "CONFERENCE",
  startsAt: "2027-04-02T04:30:00.000Z",
  price: 4999.5,
  seatsAvailable: 6,
});

let events: EventJson[];
/** The calls POST /api/events/:id/add-seats received. */
let added: { id: string; body: unknown }[];

beforeEach(() => {
  events = [anEvent(), summit];
  added = [];
  server.use(
    http.get("/api/events", () => HttpResponse.json(events)),
    http.post("/api/events/:id/add-seats", async ({ params, request }) => {
      const body = (await request.json()) as { seats: number };
      added.push({ id: String(params.id), body });
      events = events.map((event) =>
        event.id === params.id ? { ...event, seatsAvailable: event.seatsAvailable + body.seats } : event,
      );
      return HttpResponse.json(events.find((event) => event.id === params.id));
    }),
  );
  signInAs(admin);
});

type User = ReturnType<typeof renderApp>["user"];

/** Opens Add seats from the actions of the event called `name`. */
async function openAddSeats(user: User, name: string) {
  await user.click(await screen.findByRole("button", { name: `Actions for ${name}` }));
  await user.click(await screen.findByRole("menuitem", { name: "Add seats" }));
  return within(await screen.findByRole("dialog", { name: "Add seats" }));
}

/** The seats-left cell of the event called `name`. */
function seatsLeftOf(name: string) {
  const table = screen.getByRole("table", { name: "Events on sale" });
  const row = within(table).getByText(name).closest("tr")!;
  return within(row).getAllByRole("cell")[4];
}

describe("adding seats", () => {
  it("adds seats to the event, which then has that many more left", async () => {
    const { user } = renderApp("/admin");

    const dialog = await openAddSeats(user, "Product Summit");
    expect(dialog.getByText("Product Summit has 6 seats left.")).toBeInTheDocument();
    const seats = dialog.getByLabelText("Seats to add");
    await user.type(seats, "50");
    expect(seats).toHaveAccessibleDescription("That makes 56 seats left.");
    await user.click(dialog.getByRole("button", { name: "Add seats" }));

    expect(await screen.findByText("Seats added")).toBeInTheDocument();
    expect(added).toEqual([{ id: "event-summit", body: { seats: 50 } }]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(seatsLeftOf("Product Summit")).toHaveTextContent("56");
    expect(screen.getByRole("button", { name: "Actions for Product Summit" })).toHaveFocus();
  });

  it("asks for a whole number of seats", async () => {
    const { user } = renderApp("/admin");

    const dialog = await openAddSeats(user, "Product Summit");
    const seats = dialog.getByLabelText("Seats to add");
    await user.click(dialog.getByRole("button", { name: "Add seats" }));
    expect(seats).toHaveAccessibleDescription("Enter how many seats to add");
    expect(seats).toHaveFocus();

    await user.type(seats, "2.5");
    await user.click(dialog.getByRole("button", { name: "Add seats" }));
    expect(seats).toHaveAccessibleDescription("Enter a whole number of seats, at least 1");
    expect(added).toEqual([]);
  });

  it("explains when the seats couldn’t be added", async () => {
    server.use(
      http.post("/api/events/:id/add-seats", () =>
        HttpResponse.json(errorBody("EVENT_NOT_FOUND", "Event not found"), { status: 404 }),
      ),
    );
    const { user } = renderApp("/admin");

    const dialog = await openAddSeats(user, "Product Summit");
    await user.type(dialog.getByLabelText("Seats to add"), "50");
    await user.click(dialog.getByRole("button", { name: "Add seats" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent("This event is no longer on sale.");
  });

  it("closes without adding anything when cancelled", async () => {
    const { user } = renderApp("/admin");

    const dialog = await openAddSeats(user, "Product Summit");
    await user.type(dialog.getByLabelText("Seats to add"), "50");
    await user.click(dialog.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(added).toEqual([]);
    expect(seatsLeftOf("Product Summit")).toHaveTextContent("6");
  });
});
