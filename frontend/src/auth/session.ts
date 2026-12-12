import type { AuthResult } from "../api/types";

/** Where the session is kept between visits. */
const STORAGE_KEY = "box-office.session";

/** When the token stops being accepted (its `exp` claim, in seconds), or null when it cannot be read. */
function expiryOf(token: string): number | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload)) as { exp?: unknown };
    return typeof exp === "number" ? exp : null;
  } catch {
    return null;
  }
}

export interface RestoredSession {
  session: AuthResult | null;
  /** True when a stored session was found but can no longer be used, e.g. its token expired. */
  ended: boolean;
}

/** The session stored by an earlier visit, if it is still usable. Reads only; see forgetSession(). */
export function restoreSession(now = Date.now()): RestoredSession {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return { session: null, ended: false };
  }
  try {
    const session = JSON.parse(stored) as AuthResult;
    const expiry = expiryOf(session.token);
    if (expiry !== null && expiry * 1000 > now) {
      return { session, ended: false };
    }
  } catch {
    // Unreadable: treated like an expired session.
  }
  return { session: null, ended: true };
}

export function storeSession(session: AuthResult): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function forgetSession(): void {
  localStorage.removeItem(STORAGE_KEY);
}
