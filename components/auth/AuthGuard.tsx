"use client";

import { useEffect, type JSX } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { AuthSpinner } from "@/components/auth/AuthSpinner";

type Props = {
  children: React.ReactNode;
};

export function AuthGuard({ children }: Props): JSX.Element {
  const router = useRouter();
  const { status } = useAuth();

  useEffect(() => {
    if (status === "anon") router.replace("/login");
  }, [status, router]);

  if (status !== "authed") {
    return (
      <main className="flex min-h-screen flex-1 items-center justify-center bg-background">
        <AuthSpinner />
      </main>
    );
  }

  return <>{children}</>;
}
