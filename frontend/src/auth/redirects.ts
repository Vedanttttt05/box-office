import type { Location } from "react-router";

/** Router state carried to the sign-in screen: the page a signed-out visitor asked for. */
export interface SignInRedirectState {
  from?: Location;
}

/** Where to go once signed in: the page that was asked for, or What's on. */
export function destinationAfterSignIn(state: unknown): string {
  const from = (state as SignInRedirectState | null)?.from;
  return from ? `${from.pathname}${from.search}${from.hash}` : "/events";
}
