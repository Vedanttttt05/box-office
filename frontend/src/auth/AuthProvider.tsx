import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AuthResult } from "../api/types";
import { AuthContext, type AuthState } from "./AuthContext";
import { forgetSession, restoreSession, storeSession, type RestoredSession } from "./session";

/** Holds who is signed in, for every screen below it, starting from the session of an earlier visit. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<RestoredSession>(() => restoreSession());
  const queryClient = useQueryClient();

  // A stored session that can no longer be used is dropped, so it is not read again.
  useEffect(() => {
    if (state.ended) {
      forgetSession();
    }
  }, [state.ended]);

  const signIn = useCallback((result: AuthResult) => {
    storeSession(result);
    setState({ session: result, ended: false });
  }, []);

  // Whoever signs in next must not be shown this account's data, so the cache goes with the session.
  const signOut = useCallback(() => {
    forgetSession();
    queryClient.clear();
    setState({ session: null, ended: false });
  }, [queryClient]);

  const endSession = useCallback(() => {
    forgetSession();
    queryClient.clear();
    setState({ session: null, ended: true });
  }, [queryClient]);

  const value = useMemo<AuthState>(
    () => ({
      user: state.session?.user ?? null,
      token: state.session?.token ?? null,
      sessionEnded: state.ended,
      signIn,
      signOut,
      endSession,
    }),
    [state, signIn, signOut, endSession],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
