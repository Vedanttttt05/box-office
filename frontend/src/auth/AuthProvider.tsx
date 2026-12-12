import { useMemo, useState, type ReactNode } from "react";
import type { AuthResult } from "../api/types";
import { AuthContext, type AuthState } from "./AuthContext";

/** Holds who is signed in, for every screen below it. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthResult | null>(null);

  const value = useMemo<AuthState>(
    () => ({ user: session?.user ?? null, token: session?.token ?? null, signIn: setSession }),
    [session],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
