"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type JSX,
  type ReactNode,
} from "react";
import { insforge } from "@/lib/insforge-client";
import posthog from "posthog-js";

type GetCurrentUserResult = Awaited<
  ReturnType<typeof insforge.auth.getCurrentUser>
>;
type AuthUser = NonNullable<GetCurrentUserResult["data"]>["user"];
type AuthStatus = "loading" | "authed" | "anon";

type AuthContextValue = {
  status: AuthStatus;
  user: AuthUser;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser>(null);

  useEffect(() => {
    let active = true;

    insforge.auth
      .getCurrentUser()
      .then(({ data }) => {
        if (!active) return;
        if (data?.user) {
          posthog.identify(data.user.id, {
            email: data.user.email,
          });
          setUser(data.user);
          setStatus("authed");
        } else {
          setUser(null);
          setStatus("anon");
        }
      })
      .catch((err: unknown) => {
        console.error("[AuthProvider]", err);
        if (!active) return;
        setUser(null);
        setStatus("anon");
      });

    return () => {
      active = false;
    };
  }, []);

  const signOut = useCallback(async (): Promise<void> => {
    try {
      const { error } = await insforge.auth.signOut();
      if (error) console.error("[AuthProvider/signOut]", error);
    } catch (err: unknown) {
      console.error("[AuthProvider/signOut]", err);
    } finally {
      setUser(null);
      setStatus("anon");
    }
  }, []);

  return (
    <AuthContext.Provider value={{ status, user, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
