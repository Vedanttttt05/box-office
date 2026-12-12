import { useCallback, useEffect, useRef, type RefObject } from "react";
import { useSearchParams } from "react-router";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { LoadError } from "../../components/LoadError";
import { CategoryFilter } from "./CategoryFilter";
import { EventListSkeleton } from "./EventListSkeleton";
import { EventRow } from "./EventRow";
import { filtersFrom, type EventFilters } from "./filters";
import { useEventList } from "./queries";
import { SearchField } from "./SearchField";

/** Focuses `target` when "/" is pressed anywhere except while typing in a field. */
function useSlashToFocus(target: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if ((event.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable='true']")) {
        return;
      }
      event.preventDefault();
      target.current?.focus();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [target]);
}

/** What's on: the upcoming events, earliest first, narrowed by the filters in the address. */
export function EventsPage() {
  const [params, setParams] = useSearchParams();
  const filters = filtersFrom(params);
  const filtered = Object.keys(filters).length > 0;
  const events = useEventList(filters);

  const searchRef = useRef<HTMLInputElement>(null);
  useSlashToFocus(searchRef);

  /**
   * Sets one filter in the address. Typing replaces the history entry, so Back
   * leaves the page instead of undoing keystrokes; choosing a category adds one.
   */
  const setFilter = useCallback(
    (key: keyof EventFilters, value: string | undefined, { replace = false } = {}) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value) {
            next.set(key, value);
          } else {
            next.delete(key);
          }
          return next;
        },
        { replace },
      ),
    [setParams],
  );
  const searchName = useCallback((value: string) => setFilter("name", value, { replace: true }), [setFilter]);
  const searchVenue = useCallback((value: string) => setFilter("venue", value, { replace: true }), [setFilter]);
  const clearFilters = () => setParams(new URLSearchParams());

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

      <div role="search" className="mt-8 flex flex-col gap-4 sm:mt-10">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <SearchField
            label="Search events by name"
            placeholder="Search events"
            icon="search"
            value={filters.name ?? ""}
            onSearch={searchName}
            shortcut="/"
            inputRef={searchRef}
          />
          <SearchField
            label="Venue"
            placeholder="Any venue"
            icon="venue"
            value={filters.venue ?? ""}
            onSearch={searchVenue}
          />
        </div>
        <CategoryFilter value={filters.category} onChange={(category) => setFilter("category", category)} />
      </div>

      <div className="mt-8">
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
          filtered ? (
            <EmptyState
              title="No events match your search"
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            >
              Try another name or venue, or clear the filters to see everything that’s on.
            </EmptyState>
          ) : (
            <EmptyState title="Nothing on sale yet">New events appear here as soon as they’re announced.</EmptyState>
          )
        ) : (
          <ul
            aria-label="Upcoming events"
            aria-busy={events.isPlaceholderData}
            className={`border-t border-rule transition-opacity duration-200 ${events.isPlaceholderData ? "opacity-55" : ""}`}
          >
            {events.data.map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
