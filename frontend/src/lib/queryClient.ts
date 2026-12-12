import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "../api/client";

/**
 * The cache for server data. The API's own answers (including 4xx and 5xx)
 * are definitive, so only a dropped connection is worth one more try.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) =>
          error instanceof ApiError && error.code === "NETWORK_ERROR" && failureCount < 1,
        staleTime: 30_000,
      },
    },
  });
}
