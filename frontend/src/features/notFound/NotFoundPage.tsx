import { ButtonLink } from "../../components/ButtonLink";
import { EmptyState } from "../../components/EmptyState";

/** Any address the app doesn't know: says so, with a way back to What's on. */
export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-300 px-6 py-10 sm:py-14">
      <EmptyState level={1} title="Page not found" action={<ButtonLink to="/events">See what’s on</ButtonLink>}>
        There’s nothing at this address. The link may be mistyped, or the page may have moved.
      </EmptyState>
    </div>
  );
}
