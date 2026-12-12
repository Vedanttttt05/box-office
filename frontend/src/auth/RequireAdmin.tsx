import { Outlet } from "react-router";
import { ButtonLink } from "../components/ButtonLink";
import { EmptyState } from "../components/EmptyState";
import { useAuth } from "./AuthContext";

/** Routes for admins only. Anyone else signed in is told so, with a way back to What's on. */
export function RequireAdmin() {
  const { user } = useAuth();

  if (user?.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-300 px-6 py-10 sm:py-14">
        <EmptyState
          level={1}
          title="Only admins can manage events"
          action={<ButtonLink to="/events">See what’s on</ButtonLink>}
        >
          Your account can book tickets, but adding and changing events is for admins.
        </EmptyState>
      </div>
    );
  }
  return <Outlet />;
}
