import { ApiError } from "./client";

/**
 * What the UI says for an error code from the backend. Codes not listed fall
 * back to the backend's own message, which is already written for people.
 */
const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: "That email and password don’t match an account. Check them and try again.",
  NOT_ENOUGH_SEATS: "Not enough seats are left for that many tickets. Check how many are left and try again.",
  EVENT_ALREADY_STARTED: "This event has already started, so tickets can’t be booked.",
  EVENT_NOT_FOUND: "This event is no longer on sale.",
  INTERNAL_ERROR: "The server couldn’t complete that request. Try again in a moment.",
  NETWORK_ERROR: "Can’t reach the server. Check your connection and try again.",
};

/**
 * The sentence to show for a failed request. `overrides` words particular codes
 * for where they come up, such as a refusal to cancel rather than to book.
 */
export function messageFor(error: unknown, overrides: Record<string, string> = {}): string {
  if (error instanceof ApiError) {
    return overrides[error.code] ?? MESSAGES[error.code] ?? error.message;
  }
  return MESSAGES.INTERNAL_ERROR;
}
