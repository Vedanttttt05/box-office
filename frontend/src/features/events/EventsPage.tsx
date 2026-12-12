import { useCallback, useEffect, useRef, type RefObject } from "react";
import { useSearchParams } from "react-router";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { LoadError } from "../../components/LoadError";
import { CategoryFilter } from "./CategoryFilter";
import { EventListSkeleton } from "./EventListSkeleton";
import { EventRow } from "./EventRow";
import { filtersFrom, type FilterKey } from "./filters";
import { useEventList } from "./queries";
import { DateFilter, PriceFilter } from "./RangeFilters";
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
  const filtered = Object.values(filters).some(Boolean);
  const events = useEventList(filters);

  const searchRef = useRef<HTMLInputElement>(null);
  useSlashToFocus(searchRef);

  /**
   * Sets filters in the address; an empty value removes one. Typed filters
   * replace the history entry, so Back leaves the page instead of undoing
   * keystrokes, while choosing a category adds an entry Back can undo.
   */
  const setFilters = useCallback(
    (changes: Partial<Record<FilterKey, string>>, { replace = false } = {}) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value) {
              next.set(key, value);
            } else {
              next.delete(key);
            }
          }
          return next;
        },
        { replace },
      ),
    [setParams],
  );
  const searchName = useCallback((name: string) => setFilters({ name }, { replace: true }), [setFilters]);
  const searchVenue = useCallback((venue: string) => setFilters({ venue }, { replace: true }), [setFilters]);
  const changeDates = useCallback(
    (range: { from?: string; to?: string }) => setFilters({ from: range.from, to: range.to }, { replace: true }),
    [setFilters],
  );
  const changePrices = useCallback(
    (range: { minPrice?: string; maxPrice?: string }) =>
      setFilters({ minPrice: range.minPrice, maxPrice: range.maxPrice }, { replace: true }),
    [setFilters],
  );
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
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <CategoryFilter value={filters.category} onChange={(category) => setFilters({ category })} />
          <span aria-hidden="true" className="hidden h-6 w-px bg-rule sm:block" />
          <div className="flex flex-wrap gap-2">
            <DateFilter from={filters.from} to={filters.to} onChange={changeDates} />
            <PriceFilter minPrice={filters.minPrice} maxPrice={filters.maxPrice} onChange={changePrices} />
          </div>
          {filtered && events.data?.length !== 0 && (
            <Button variant="quiet" onClick={clearFilters} className="-ml-1 sm:ml-auto">
              Clear filters
            </Button>
          )}
        </div>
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
              Try different filters, or clear them to see everything that’s on.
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
