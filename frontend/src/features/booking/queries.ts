import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Booking } from "../../api/types";
import { useApi } from "../../api/useApi";
import { eventKeys } from "../events/queries";

/** POST /api/events/:id/book: books that many tickets for the signed-in user. */
export function useBookTickets(eventId: string) {
  const request = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tickets: number) =>
      request<Booking>(`/api/events/${eventId}/book`, { method: "POST", body: { tickets } }),
    // Booked or turned down, the seats left have likely changed.
    onSettled: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
}
