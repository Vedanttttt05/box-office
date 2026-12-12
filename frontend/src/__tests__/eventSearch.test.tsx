import { screen, waitFor, within } from "@testing-library/react";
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
  venue: "Riverside Convention Centre",
  category: "CONFERENCE",
  startsAt: "2027-04-02T04:30:00.000Z",
});

/** The query of every GET /api/events/search, in order; each answers with `results`. */
let searches: Record<string, string>[];
let results: ReturnType<typeof anEvent>[];

beforeEach(() => {
  searches = [];
  results = [];
  server.use(
    http.get("/api/events", () => HttpResponse.json([neon, summit])),
    http.get("/api/events/search", ({ request }) => {
      searches.push(Object.fromEntries(new URL(request.url).searchParams));
      return HttpResponse.json(results);
    }),
  );
  signInAs(ada);
});

const listedNames = () =>
  within(screen.getByRole("list", { name: "Upcoming events" }))
    .getAllByRole("heading")
    .map((heading) => heading.textContent);

describe("searching what’s on", () => {
  it("searches by event name as the user types", async () => {
    results = [neon];
    const { user } = renderApp("/events");
    await screen.findByText("2 events");

    await user.type(screen.getByRole("searchbox", { name: "Search events by name" }), "neon");

    await waitFor(() => expect(listedNames()).toEqual(["Neon Harbour Live"]));
    expect(searches.at(-1)).toEqual({ name: "neon" });
    expect(window.location.search).toBe("?name=neon");
  });

  it("searches by venue", async () => {
    results = [summit];
    const { user } = renderApp("/events");
    await screen.findByText("2 events");

    await user.type(screen.getByRole("searchbox", { name: "Venue" }), "riverside");

    await waitFor(() => expect(listedNames()).toEqual(["Product Summit"]));
    expect(searches.at(-1)).toEqual({ venue: "riverside" });
  });

  it("opens with the search in the address", async () => {
    results = [summit];

    renderApp("/events?name=summit&venue=river");

    await waitFor(() => expect(listedNames()).toEqual(["Product Summit"]));
    expect(screen.getByRole("searchbox", { name: "Search events by name" })).toHaveValue("summit");
    expect(screen.getByRole("searchbox", { name: "Venue" })).toHaveValue("river");
    expect(searches).toEqual([{ name: "summit", venue: "river" }]);
  });

  it("says when nothing matches, and clears the search", async () => {
    const { user } = renderApp("/events?name=opera");

    expect(await screen.findByRole("heading", { name: "No events match your search" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));

    await waitFor(() => expect(listedNames()).toEqual(["Neon Harbour Live", "Product Summit"]));
    expect(screen.getByRole("searchbox", { name: "Search events by name" })).toHaveValue("");
    expect(window.location.search).toBe("");
  });

  it("jumps to the search box when / is pressed", async () => {
    const { user } = renderApp("/events");
    await screen.findByText("2 events");

    await user.keyboard("/");

    expect(screen.getByRole("searchbox", { name: "Search events by name" })).toHaveFocus();
  });
});
