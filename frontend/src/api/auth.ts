import { apiRequest } from "./client";
import type { AuthResult } from "./types";

export interface Credentials {
  email: string;
  password: string;
}

/**
 * POST /api/auth/login.
 * @throws ApiError INVALID_CREDENTIALS when the pair matches no account.
 */
export const login = (credentials: Credentials) =>
  apiRequest<AuthResult>("/api/auth/login", { method: "POST", body: credentials });
