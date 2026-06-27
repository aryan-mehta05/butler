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
import { useRouter } from "next/navigation";
import { insforge } from "@/lib/insforge-client";
import { SessionExpiredModal } from "@/components/auth/SessionExpiredModal";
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
  // Called by authenticated data calls when the session has expired mid-use
  // (no live token / a 401) → surfaces the re-auth modal.
  markSessionExpired: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  const router = useRouter();
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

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

  const markSessionExpired = useCallback((): void => {
    setSessionExpired(true);
  }, []);

  // Re-auth: navigate to login FIRST (so the protected AuthGuard doesn't steal
  // the redirect and drop the reason), then clear the session in the background.
  const handleReauth = useCallback((): void => {
    setSessionExpired(false);
    router.replace("/login?reason=session-expired");
    void signOut();
  }, [router, signOut]);

  return (
    <AuthContext.Provider value={{ status, user, signOut, markSessionExpired }}>
      {children}
      <SessionExpiredModal open={sessionExpired} onReauth={handleReauth} />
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
