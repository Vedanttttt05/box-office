import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Event, NewEvent } from "../../api/types";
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
