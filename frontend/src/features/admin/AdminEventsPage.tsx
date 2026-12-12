import { EmptyState } from "../../components/EmptyState";
import { LoadError } from "../../components/LoadError";
import { useUpcomingEvents } from "../events/queries";
import { AdminEventsSkeleton } from "./AdminEventsSkeleton";
import { EventsTable } from "./EventsTable";
import { NewEventButton } from "./NewEventButton";

/** Manage events: everything on sale, for admins to look after. */
export function AdminEventsPage() {
  const events = useUpcomingEvents();

  return (
    <div className="mx-auto max-w-300 px-6 py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h1 className="type-poster text-4xl">Manage events</h1>
          <p className="mt-3 max-w-xl text-ink-soft">
            Everything on sale, soonest first. Events leave this list once they start.
          </p>
        </div>
        <NewEventButton />
      </div>

      <div className="mt-8 sm:mt-10">
        {events.isPending ? (
          <AdminEventsSkeleton />
        ) : events.isError ? (
          <LoadError
            title="The events couldn’t be loaded."
            error={events.error}
            onRetry={() => events.refetch()}
            retrying={events.isFetching}
          />
        ) : events.data.length === 0 ? (
          <EmptyState title="No events on sale">Events you create show up here until they start.</EmptyState>
        ) : (
          <EventsTable events={events.data} />
        )}
      </div>
    </div>
  );
}
