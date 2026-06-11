"use client";

import { useEffect, type JSX } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { AuthSpinner } from "@/components/auth/AuthSpinner";

export default function AuthCallbackPage(): JSX.Element {
  const router = useRouter();
  const { status } = useAuth();

  useEffect(() => {
    if (status === "authed") router.replace("/dashboard");
    else if (status === "anon") router.replace("/login?error=oauth");
  }, [status, router]);

  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-background">
      <AuthSpinner label="Signing you in…" />
    </main>
  );
}
