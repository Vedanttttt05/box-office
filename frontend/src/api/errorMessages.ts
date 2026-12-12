import { ApiError } from "./client";

/**
 * What the UI says for an error code from the backend. Codes not listed fall
 * back to the backend's own message, which is already written for people.
 */
const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: "That email and password don’t match an account. Check them and try again.",
  INTERNAL_ERROR: "The server couldn’t complete that request. Try again in a moment.",
  NETWORK_ERROR: "Can’t reach the server. Check your connection and try again.",
};

/** The sentence to show for a failed request. */
export function messageFor(error: unknown): string {
  if (error instanceof ApiError) {
    return MESSAGES[error.code] ?? error.message;
  }
  return MESSAGES.INTERNAL_ERROR;
}
