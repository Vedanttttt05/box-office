import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./AuthContext";
import { destinationAfterSignIn } from "./redirects";

/**
 * Routes for signed-out visitors only (sign-in and registration). Once someone
 * is signed in, including the moment one of these forms succeeds, they are
 * sent on to the page they asked for, or to What's on.
 */
export function SignedOutOnly() {
  const { user } = useAuth();
  const location = useLocation();

  if (user) {
    return <Navigate to={destinationAfterSignIn(location.state)} replace />;
  }
  return <Outlet />;
}
