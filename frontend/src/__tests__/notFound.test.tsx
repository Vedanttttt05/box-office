import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ada, signInAs } from "./support/fixtures";
import { renderApp } from "./support/render";

describe("an address that leads nowhere", () => {
  it("says so, with a way back to What’s on, keeping the navigation", async () => {
    signInAs(ada);
    renderApp("/concerts/next-week");

    expect(await screen.findByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(
      screen.getByText("There’s nothing at this address. The link may be mistyped, or the page may have moved."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See what’s on" })).toHaveAttribute("href", "/events");
    expect(screen.getByRole("link", { name: "My tickets" })).toBeInTheDocument();
  });

  it("asks someone signed out to sign in first", async () => {
    renderApp("/concerts/next-week");

    expect(await screen.findByRole("heading", { level: 1, name: "Sign in" })).toBeInTheDocument();
  });
});
