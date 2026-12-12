import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./AuthContext";
import type { SignInRedirectState } from "./redirects";

/** Routes for signed-in users only. Anyone else is sent to sign in, remembering where they were going. */
export function RequireAuth() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    const state: SignInRedirectState = { from: location };
    return <Navigate to="/" replace state={state} />;
  }
  return <Outlet />;
}
