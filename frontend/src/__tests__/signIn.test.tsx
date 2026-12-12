import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { ada, authResultFor, errorBody } from "./support/fixtures";
import { renderApp } from "./support/render";
import { server } from "./support/server";

/** Answers POST /api/auth/login with `respond()`, recording every body it receives. */
function answerLogin(respond: () => Response | Promise<Response>) {
  const bodies: unknown[] = [];
  server.use(
    http.post("/api/auth/login", async ({ request }) => {
      bodies.push(await request.json());
      return respond();
    }),
  );
  return bodies;
}

describe("signing in", () => {
  it("shows the sign-in form to a signed-out visitor", () => {
    renderApp("/");

    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/register");
  });

  it("asks for the email and password before sending anything", async () => {
    const bodies = answerLogin(() => HttpResponse.json(authResultFor(ada)));
    const { user } = renderApp("/");

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.getByLabelText("Email")).toBeInvalid();
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Enter your email");
    expect(screen.getByLabelText("Password")).toBeInvalid();
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription("Enter your password");
    expect(bodies).toHaveLength(0);
  });

  it("clears a field's message once it is filled in", async () => {
    const { user } = renderApp("/");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await user.type(screen.getByLabelText("Email"), "ada@example.com");

    expect(screen.getByLabelText("Email")).toBeValid();
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("");
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription("Enter your password");
  });

  it("can show the password while it is typed", async () => {
    const { user } = renderApp("/");

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  });

  it("signs in with the email and password, then opens What’s on", async () => {
    const bodies = answerLogin(() => HttpResponse.json(authResultFor(ada)));
    server.use(http.get("/api/events", () => HttpResponse.json([])));
    const { user } = renderApp("/");

    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-horse");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("heading", { name: "What’s on" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/events");
    expect(bodies).toEqual([{ email: "ada@example.com", password: "correct-horse" }]);
  });

  it("disables the button while it signs in", async () => {
    let answer!: () => void;
    const answered = new Promise<void>((resolve) => (answer = resolve));
    answerLogin(async () => {
      await answered;
      return HttpResponse.json(errorBody("INVALID_CREDENTIALS", "Invalid email or password"), { status: 401 });
    });
    const { user } = renderApp("/");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-horse");

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("button", { name: "Signing in…" })).toBeDisabled();
    answer();
    expect(await screen.findByRole("button", { name: "Sign in" })).toBeEnabled();
  });

  it("explains when the email and password don’t match an account", async () => {
    answerLogin(() =>
      HttpResponse.json(errorBody("INVALID_CREDENTIALS", "Invalid email or password"), { status: 401 }),
    );
    const { user } = renderApp("/");

    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That email and password don’t match an account. Check them and try again.",
    );
    expect(window.location.pathname).toBe("/");
  });

  it("explains when the server fails", async () => {
    answerLogin(() => HttpResponse.json(errorBody("INTERNAL_ERROR", "Something went wrong"), { status: 500 }));
    const { user } = renderApp("/");

    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-horse");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The server couldn’t complete that request. Try again in a moment.",
    );
  });
});
