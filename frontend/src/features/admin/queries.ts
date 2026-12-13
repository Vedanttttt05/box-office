import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Event, EventUpdate, NewEvent } from "../../api/types";
import { useApi } from "../../api/useApi";
import { eventKeys } from "../events/queries";

/** POST /api/events: puts a new event on sale. */
export function useCreateEvent() {
  const request = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (event: NewEvent) => request<Event>("/api/events", { method: "POST", body: event }),
    // Every list should now include it. Waited for, so it's in the table as the form closes.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

/** PUT /api/events/:id: changes some of an event's details. */
export function useUpdateEvent(eventId: string) {
  const request = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: EventUpdate) =>
      request<Event>(`/api/events/${eventId}`, { method: "PUT", body: changes }),
    // Every list shows the event; waited for, so the table has the change as the form closes.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

/** POST /api/events/:id/add-seats: puts more of an event's seats on sale. */
export function useAddSeats(eventId: string) {
  const request = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (seats: number) =>
      request<Event>(`/api/events/${eventId}/add-seats`, { method: "POST", body: { seats } }),
    // Every list shows the seats left; waited for, so the table has the new count as the dialog closes.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

/** DELETE /api/events/:id: removes an event nobody has booked. */
export function useDeleteEvent(eventId: string) {
  const request = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => request<void>(`/api/events/${eventId}`, { method: "DELETE" }),
    // Deleted or refused, the lists may have changed. Not awaited: the dialog asking lives in the
    // event's row, so it must hear back before the refetch takes the row away.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}
