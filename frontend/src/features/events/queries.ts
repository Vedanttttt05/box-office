import { useQuery } from "@tanstack/react-query";
import type { Event } from "../../api/types";
import { useApi } from "../../api/useApi";

/** Cache keys for event data; invalidating `all` refreshes every event list. */
export const eventKeys = {
  all: ["events"] as const,
  upcoming: () => [...eventKeys.all, "upcoming"] as const,
};

/** GET /api/events: events that have not started yet, earliest first. */
export function useUpcomingEvents() {
  const request = useApi();
  return useQuery({
    queryKey: eventKeys.upcoming(),
    queryFn: () => request<Event[]>("/api/events"),
  });
}
