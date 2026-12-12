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

  it("keeps what’s typed after a pause, spaces included", async () => {
    const { user } = renderApp("/events");
    await screen.findByText("2 events");
    const search = screen.getByRole("searchbox", { name: "Search events by name" });

    await user.type(search, "neon ");
    await waitFor(() => expect(searches.at(-1)).toEqual({ name: "neon" }));
    await user.type(search, "harbour");

    expect(search).toHaveValue("neon harbour");
    await waitFor(() => expect(searches.at(-1)).toEqual({ name: "neon harbour" }));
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

describe("filtering what’s on by category", () => {
  it("shows only the chosen category", async () => {
    results = [summit];
    const { user } = renderApp("/events");
    await screen.findByText("2 events");

    await user.click(screen.getByRole("radio", { name: "Conferences" }));

    await waitFor(() => expect(listedNames()).toEqual(["Product Summit"]));
    expect(screen.getByRole("radio", { name: "Conferences" })).toBeChecked();
    expect(searches.at(-1)).toEqual({ category: "CONFERENCE" });
    expect(window.location.search).toBe("?category=CONFERENCE");
  });

  it("offers every category, with All chosen at first", async () => {
    renderApp("/events");
    await screen.findByText("2 events");

    const radios = within(screen.getByRole("radiogroup", { name: "Category" })).getAllByRole("radio");
    const names = ["All", "Concerts", "Conferences", "Sports", "Theatre"];
    expect(radios).toHaveLength(names.length);
    radios.forEach((radio, index) => expect(radio).toHaveAccessibleName(names[index]));
    expect(radios[0]).toBeChecked();
  });

  it("goes back to every category with All", async () => {
    results = [summit];
    const { user } = renderApp("/events?category=CONFERENCE");
    await waitFor(() => expect(listedNames()).toEqual(["Product Summit"]));

    await user.click(screen.getByRole("radio", { name: "All" }));

    await waitFor(() => expect(listedNames()).toEqual(["Neon Harbour Live", "Product Summit"]));
    expect(window.location.search).toBe("");
  });

  it("combines the category with a search", async () => {
    results = [summit];

    renderApp("/events?name=summit&category=CONFERENCE");

    await waitFor(() => expect(listedNames()).toEqual(["Product Summit"]));
    expect(searches).toEqual([{ name: "summit", category: "CONFERENCE" }]);
  });
});

describe("filtering what’s on by dates and price", () => {
  it("narrows to the chosen dates, as whole days in the viewer’s time zone", async () => {
    results = [neon];
    const { user } = renderApp("/events");
    await screen.findByText("2 events");

    await user.click(screen.getByRole("button", { name: "Dates" }));
    await user.type(screen.getByLabelText("From"), "2027-03-01");
    await user.type(screen.getByLabelText("To"), "2027-03-31");

    await waitFor(() => expect(listedNames()).toEqual(["Neon Harbour Live"]));
    // The tests run in UTC, so the viewer's days start and end at midnight UTC.
    expect(searches.at(-1)).toEqual({ from: "2027-03-01T00:00:00.000Z", to: "2027-03-31T23:59:59.999Z" });
    expect(window.location.search).toBe("?from=2027-03-01&to=2027-03-31");
    expect(screen.getByRole("button", { name: "1 Mar – 31 Mar 2027" })).toBeInTheDocument();
  });

  it("refuses an end date before the start date", async () => {
    const { user } = renderApp("/events");
    await screen.findByText("2 events");

    await user.click(screen.getByRole("button", { name: "Dates" }));
    await user.type(screen.getByLabelText("From"), "2027-03-31");
    await user.type(screen.getByLabelText("To"), "2027-03-01");

    expect(screen.getByLabelText("To")).toHaveAccessibleDescription("Choose an end date on or after the start date.");
    expect(window.location.search).toBe("?from=2027-03-31");
  });

  it("narrows to the chosen price range", async () => {
    results = [neon];
    const { user } = renderApp("/events");
    await screen.findByText("2 events");

    await user.click(screen.getByRole("button", { name: "Price" }));
    await user.type(screen.getByLabelText("Lowest price"), "500");
    await user.type(screen.getByLabelText("Highest price"), "2000");

    await waitFor(() => expect(searches.at(-1)).toEqual({ minPrice: "500", maxPrice: "2000" }));
    expect(window.location.search).toBe("?minPrice=500&maxPrice=2000");
    expect(screen.getByRole("button", { name: "₹500 – ₹2,000" })).toBeInTheDocument();
  });

  it("refuses a highest price below the lowest", async () => {
    const { user } = renderApp("/events");
    await screen.findByText("2 events");

    await user.click(screen.getByRole("button", { name: "Price" }));
    await user.type(screen.getByLabelText("Lowest price"), "2000");
    await user.type(screen.getByLabelText("Highest price"), "500");

    expect(screen.getByLabelText("Highest price")).toHaveAccessibleDescription(
      "Choose a highest price at or above the lowest.",
    );
    await waitFor(() => expect(window.location.search).toBe("?minPrice=2000"));
    // Still on screen, explained, once the lowest price has applied.
    expect(screen.getByLabelText("Highest price")).toHaveValue("500");
    expect(screen.getByLabelText("Highest price")).toHaveAccessibleDescription(
      "Choose a highest price at or above the lowest.",
    );
  });

  it("opens with the dates and prices in the address", async () => {
    results = [neon];

    renderApp("/events?from=2027-03-01&minPrice=500");

    await waitFor(() => expect(listedNames()).toEqual(["Neon Harbour Live"]));
    expect(searches).toEqual([{ from: "2027-03-01T00:00:00.000Z", minPrice: "500" }]);
    expect(screen.getByRole("button", { name: "From 1 Mar 2027" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "From ₹500" })).toBeInTheDocument();
  });
});
