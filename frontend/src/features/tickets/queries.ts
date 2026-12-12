import { useQuery } from "@tanstack/react-query";
import type { MyBooking } from "../../api/types";
import { useApi } from "../../api/useApi";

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
