"use client";

import { useEffect, type JSX } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { AuthSpinner } from "@/components/auth/AuthSpinner";
import { trackSignInCompleted } from "@/lib/analytics";

export default function AuthCallbackPage(): JSX.Element {
  const router = useRouter();
  const { status } = useAuth();

  // The "event" here is the OAuth code exchange resolving (an external-system
  // sync), not a user click — there is no handler to attach to, so reacting to
  // the resolved auth status in an effect is the correct place to capture it.
  useEffect(() => {
    if (status === "authed") {
      trackSignInCompleted();
      router.replace("/dashboard");
    } else if (status === "anon") {
      router.replace("/login?error=oauth");
    }
  }, [status, router]);

  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-background">
      <AuthSpinner label="Signing you in…" />
    </main>
  );
}
