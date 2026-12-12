import { useCallback } from "react";
import { useAuth } from "../auth/AuthContext";
import { ApiError, apiRequest, type RequestOptions } from "./client";

/**
 * apiRequest on behalf of the signed-in user: sends their token, and ends the
 * session when the server no longer accepts it (401), which sends them to sign in.
 */
export function useApi() {
  const { token, endSession } = useAuth();

  return useCallback(
    async <T>(path: string, options: Omit<RequestOptions, "token"> = {}): Promise<T> => {
      try {
        return await apiRequest<T>(path, { ...options, token });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          endSession();
        }
        throw error;
      }
    },
    [token, endSession],
  );
}
