import { createContext, useContext } from "react";
import type { AuthResult, User } from "../api/types";

export interface AuthState {
  /** The signed-in user, or null when signed out. */
  user: User | null;
  /** The token sent with every request that needs a signed-in user. */
  token: string | null;
  /** Starts a session from a successful sign-in or registration. */
  signIn: (result: AuthResult) => void;
}

export const AuthContext = createContext<AuthState | null>(null);

/** The current session. Only works below <AuthProvider>. */
export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return auth;
}
