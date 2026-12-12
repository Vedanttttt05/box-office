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

export interface Registration extends Credentials {
  name: string;
}

/**
 * POST /api/auth/register: creates the account and signs it in.
 * @throws ApiError EMAIL_TAKEN when an account already uses the email.
 */
export const register = (registration: Registration) =>
  apiRequest<AuthResult>("/api/auth/register", { method: "POST", body: registration });
