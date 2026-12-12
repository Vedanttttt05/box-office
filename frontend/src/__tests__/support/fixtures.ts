/** Shapes the backend sends, kept local so the tests describe the API rather than the app's own types. */
type Role = "USER" | "ADMIN";

interface UserJson {
  id: string;
  name: string;
  email: string;
  role: Role;
}

/** base64url, as used by JWTs. */
const base64Url = (value: object) =>
  btoa(JSON.stringify(value)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/**
 * A JWT-shaped token like the backend issues. The frontend never checks the
 * signature, only reads the claims, so a fixed one is enough.
 * @param expiresInSeconds From now; negative for a token that has already expired.
 */
export function fakeToken(user: UserJson, expiresInSeconds = 24 * 60 * 60): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return `${base64Url({ alg: "HS256", typ: "JWT" })}.${base64Url({ sub: user.id, role: user.role, exp })}.signature`;
}

export const ada: UserJson = { id: "user-ada", name: "Ada Lovelace", email: "ada@example.com", role: "USER" };

export const admin: UserJson = { id: "user-admin", name: "Grace Hopper", email: "admin@example.com", role: "ADMIN" };

/** The body of a successful POST /api/auth/login or /register. */
export const authResultFor = (user: UserJson) => ({ token: fakeToken(user), user });

/** The body of an error response, in the one shape every API error has. */
export const errorBody = (code: string, message: string) => ({ error: { code, message } });

/** Where the app keeps the session between visits. */
export const SESSION_KEY = "box-office.session";

/**
 * Starts the test signed in as `user`, as if they had signed in on an earlier visit.
 * @param expiresInSeconds From now; negative for a session that has already expired.
 */
export function signInAs(user: UserJson, expiresInSeconds?: number): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token: fakeToken(user, expiresInSeconds), user }));
}
