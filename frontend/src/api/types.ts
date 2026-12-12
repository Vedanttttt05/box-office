/** Mirrors PublicUser and AuthResult in backend/src/services/authService.ts. */
export type Role = "USER" | "ADMIN";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

/** What a successful sign-in or registration returns. */
export interface AuthResult {
  token: string;
  user: User;
}
