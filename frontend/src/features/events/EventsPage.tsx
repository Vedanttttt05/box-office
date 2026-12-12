import { EmptyState } from "../../components/EmptyState";
import { LoadError } from "../../components/LoadError";
import { EventListSkeleton } from "./EventListSkeleton";
import { EventRow } from "./EventRow";
import { useUpcomingEvents } from "./queries";

/** What's on: the upcoming events, earliest first. */
export function EventsPage() {
  const events = useUpcomingEvents();

  return (
    <div className="mx-auto max-w-300 px-6 py-10 sm:py-14">
      <div className="flex items-end justify-between gap-4">
        <h1 className="type-poster text-4xl">What’s on</h1>
        {events.data && (
          <p className="pb-1 text-ink-soft tabular-nums">
            {`${events.data.length} ${events.data.length === 1 ? "event" : "events"}`}
          </p>
        )}
      </div>

      <div className="mt-8 sm:mt-10">
        {events.isPending ? (
          <EventListSkeleton />
        ) : events.isError ? (
          <LoadError
            title="The events couldn’t be loaded."
            error={events.error}
            onRetry={() => events.refetch()}
            retrying={events.isFetching}
          />
        ) : events.data.length === 0 ? (
          <EmptyState title="Nothing on sale yet">New events appear here as soon as they’re announced.</EmptyState>
        ) : (
          <ul aria-label="Upcoming events" className="border-t border-rule">
            {events.data.map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
