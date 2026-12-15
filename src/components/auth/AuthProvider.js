"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";

const AuthContext = createContext(null);

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [adminState, setAdminState] = useState({ userId: null, value: false });
  const router = useRouter();
  const userId = user?.id ?? null;

  useEffect(() => {
    let isMounted = true;
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) {
        return;
      }

      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setIsLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Ask the server once per signed-in user if they are an admin.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    fetch("/api/admin/me")
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => {
        if (!cancelled) {
          setAdminState({ userId, value: body?.data?.is_admin === true });
        }
      })
      .catch(() => {
        if (!cancelled) setAdminState({ userId, value: false });
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // null = still checking, true = admin, false = normal user or signed out
  const isAdmin = !userId
    ? false
    : adminState.userId === userId
      ? adminState.value
      : null;

  const signOut = useCallback(async () => {
    const { error } = await createClient().auth.signOut();

    if (error) {
      throw error;
    }

    router.replace("/");
  }, [router]);

  const value = useMemo(
    () => ({ session, user, isLoading, isAdmin, signOut }),
    [session, user, isLoading, isAdmin, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useAuth_context();
  return context;
}

function useAuth_context() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
}