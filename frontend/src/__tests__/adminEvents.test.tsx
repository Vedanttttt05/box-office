import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { ada, admin, anEvent, errorBody, signInAs } from "./support/fixtures";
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

/** The rows of the events table, without its header row. */
const eventRows = () => within(screen.getByRole("table", { name: "Events on sale" })).getAllByRole("row").slice(1);

describe("managing events", () => {
  it("lists the events on sale for admins, with everything about each", async () => {
    signInAs(admin);
    server.use(http.get("/api/events", () => HttpResponse.json([neon, summit])));
    renderApp("/admin");

    expect(await screen.findByRole("heading", { level: 1, name: "Manage events" })).toBeInTheDocument();
    const table = await screen.findByRole("table", { name: "Events on sale" });
    for (const column of ["Event", "Category", "Date", "Venue", "Price", "Seats left"]) {
      expect(within(table).getByRole("columnheader", { name: column })).toBeInTheDocument();
    }

    const [first, second] = eventRows();
    const event = within(first).getByRole("rowheader");
    expect(within(event).getByText("Neon Harbour Live")).toBeInTheDocument();
    expect(within(event).getByText("NEON-27")).toBeInTheDocument();
    const cells = within(first).getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("Concert");
    expect(within(cells[1]).getByText("Sun 14 Mar 2027")).toBeInTheDocument();
    expect(within(cells[1]).getByText("2:00 pm")).toBeInTheDocument();
    expect(cells[2]).toHaveTextContent("Harbour Arena");
    expect(cells[3]).toHaveTextContent("₹1,200");
    expect(cells[4]).toHaveTextContent("312");

    expect(within(second).getByRole("rowheader")).toHaveTextContent("Product Summit");
    expect(within(second).getAllByRole("cell")[3]).toHaveTextContent("₹4,999.50");
    expect(within(second).getAllByRole("cell")[4]).toHaveTextContent("6");
  });

  it("shows that the events are loading", async () => {
    signInAs(admin);
    let release!: () => void;
    server.use(
      http.get("/api/events", async () => {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return HttpResponse.json([neon]);
      }),
    );
    renderApp("/admin");

    expect(await screen.findByRole("status")).toHaveTextContent("Loading events…");
    release();
    expect(await screen.findByRole("table", { name: "Events on sale" })).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("explains when the events couldn’t be loaded, and tries again", async () => {
    signInAs(admin);
    let failed = false;
    server.use(
      http.get("/api/events", () => {
        if (!failed) {
          failed = true;
          return HttpResponse.json(errorBody("INTERNAL_ERROR", "Something went wrong"), { status: 500 });
        }
        return HttpResponse.json([neon]);
      }),
    );
    const { user } = renderApp("/admin");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("The events couldn’t be loaded.");
    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("table", { name: "Events on sale" })).toBeInTheDocument();
  });

  it("says when no events are on sale", async () => {
    signInAs(admin);
    server.use(http.get("/api/events", () => HttpResponse.json([])));
    renderApp("/admin");

    expect(await screen.findByRole("heading", { name: "No events on sale" })).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("keeps the page to admins", async () => {
    signInAs(ada);
    renderApp("/admin");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Only admins can manage events" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See what’s on" })).toHaveAttribute("href", "/events");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
