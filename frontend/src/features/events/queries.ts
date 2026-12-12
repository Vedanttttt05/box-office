import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Event } from "../../api/types";
import { useApi } from "../../api/useApi";
import { searchQueryOf, type EventFilters } from "./filters";

/** Cache keys for event data; invalidating `all` refreshes every event list. */
export const eventKeys = {
  all: ["events"] as const,
  upcoming: () => [...eventKeys.all, "upcoming"] as const,
  search: (query: string) => [...eventKeys.all, "search", query] as const,
};

/** GET /api/events: events that have not started yet, earliest first. */
export function useUpcomingEvents() {
  const request = useApi();
  return useQuery({
    queryKey: eventKeys.upcoming(),
    queryFn: () => request<Event[]>("/api/events"),
  });
}

/**
 * The upcoming events matching `filters`: GET /api/events/search when any is
 * set, otherwise the plain list. While new results load, the last ones stay up.
 */
export function useEventList(filters: EventFilters) {
  const request = useApi();
  const query = searchQueryOf(filters);
  return useQuery({
    queryKey: query ? eventKeys.search(query) : eventKeys.upcoming(),
    queryFn: () => request<Event[]>(query ? `/api/events/search?${query}` : "/api/events"),
    placeholderData: keepPreviousData,
  });
}

/**
 * One upcoming event, found in GET /api/events since the API has no
 * single-event endpoint; null when it isn't listed, e.g. once it has started.
 * An event already in any cached list shows straight away while that loads.
 */
export function useEvent(id: string) {
  const request = useApi();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: eventKeys.upcoming(),
    queryFn: () => request<Event[]>("/api/events"),
    select: (events) => events.find((event) => event.id === id) ?? null,
    placeholderData: () => {
      const cached = queryClient
        .getQueriesData<Event[]>({ queryKey: eventKeys.all })
        .flatMap(([, events]) => events ?? [])
        .find((event) => event.id === id);
      return cached ? [cached] : undefined;
    },
  });
}
