import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../../App";

/**
 * Renders the whole app as a browser would after opening `path`.
 * Returns Testing Library's queries plus a `user` for realistic typing and clicking.
 */
export function renderApp(path = "/") {
  window.history.replaceState(null, "", path);
  return { user: userEvent.setup(), ...render(<App />) };
}
