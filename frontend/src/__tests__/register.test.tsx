import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { ada, authResultFor, errorBody } from "./support/fixtures";
import { renderApp } from "./support/render";
import { server } from "./support/server";

/** Answers POST /api/auth/register with `respond()`, recording every body it receives. */
function answerRegister(respond: () => Response | Promise<Response>) {
  const bodies: unknown[] = [];
  server.use(
    http.post("/api/auth/register", async ({ request }) => {
      bodies.push(await request.json());
      return respond();
    }),
  );
  return bodies;
}

describe("creating an account", () => {
  it("opens the form from the sign-in screen", async () => {
    const { user } = renderApp("/");

    await user.click(screen.getByRole("link", { name: "Create account" }));

    expect(screen.getByRole("heading", { name: "Create account" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/register");
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription("At least 8 characters");
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/");
  });

  it("checks every field before sending anything", async () => {
    const bodies = answerRegister(() => HttpResponse.json(authResultFor(ada), { status: 201 }));
    const { user } = renderApp("/register");

    await user.type(screen.getByLabelText("Email"), "ada@");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription("Enter your name");
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "Enter a valid email address, like name@example.com",
    );
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription("Use at least 8 characters");
    expect(bodies).toHaveLength(0);
  });

  it("moves focus to the first field that needs fixing", async () => {
    const { user } = renderApp("/register");

    await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
    await user.type(screen.getByLabelText("Email"), "ada@");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByLabelText("Email")).toHaveFocus();
  });

  it("creates the account, signs in and opens What’s on", async () => {
    const bodies = answerRegister(() => HttpResponse.json(authResultFor(ada), { status: 201 }));
    server.use(http.get("/api/events", () => HttpResponse.json([])));
    const { user } = renderApp("/register");

    await user.type(screen.getByLabelText("Name"), "  Ada Lovelace ");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-horse");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("heading", { name: "What’s on" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/events");
    expect(bodies).toEqual([{ name: "Ada Lovelace", email: "ada@example.com", password: "correct-horse" }]);
  });

  it("disables the button while it creates the account", async () => {
    let answer!: () => void;
    const answered = new Promise<void>((resolve) => (answer = resolve));
    answerRegister(async () => {
      await answered;
      return HttpResponse.json(errorBody("EMAIL_TAKEN", "Email is already registered"), { status: 409 });
    });
    const { user } = renderApp("/register");
    await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-horse");

    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("button", { name: "Creating account…" })).toBeDisabled();
    answer();
    expect(await screen.findByRole("button", { name: "Create account" })).toBeEnabled();
  });

  it("offers to sign in when the email already has an account", async () => {
    answerRegister(() =>
      HttpResponse.json(errorBody("EMAIL_TAKEN", "Email is already registered"), { status: 409 }),
    );
    const { user } = renderApp("/register");

    await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-horse");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("An account already uses this email.");
    expect(within(alert).getByRole("link", { name: "Sign in instead" })).toHaveAttribute("href", "/");
  });
});
