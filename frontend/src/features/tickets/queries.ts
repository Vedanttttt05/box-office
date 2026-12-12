import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Booking, MyBooking } from "../../api/types";
import { useApi } from "../../api/useApi";
import { eventKeys } from "../events/queries";

/** Cache keys for the user's bookings; invalidating `all` refreshes My tickets. */
export const bookingKeys = {
  all: ["bookings"] as const,
  mine: () => [...bookingKeys.all, "mine"] as const,
};

/** GET /api/bookings/me: the signed-in user's bookings, most recently booked first. */
export function useMyBookings() {
  const request = useApi();
  return useQuery({
    queryKey: bookingKeys.mine(),
    queryFn: () => request<MyBooking[]>("/api/bookings/me"),
  });
}

/** POST /api/bookings/:id/cancel: cancels one of the signed-in user's bookings. */
export function useCancelBooking() {
  const request = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: string) => request<Booking>(`/api/bookings/${bookingId}/cancel`, { method: "POST" }),
    // Moves the booking to Cancelled straight away, rather than once My tickets has refetched.
    onSuccess: (_cancelled, bookingId) => {
      queryClient.setQueryData<MyBooking[]>(bookingKeys.mine(), (bookings) =>
        bookings?.map((booking): MyBooking => (booking.id === bookingId ? { ...booking, status: "CANCELLED" } : booking)),
      );
    },
    // Cancelled or refused, the bookings and the seats left have likely changed. Not awaited, so
    // whoever asked hears back as soon as the server answers.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: bookingKeys.all });
      void queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}
