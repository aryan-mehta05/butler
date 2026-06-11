"use client";

import { useState, type JSX } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { trackSignOutClicked } from "@/lib/analytics";
import posthog from "posthog-js";

export function SignOutButton(): JSX.Element {
  const router = useRouter();
  const { signOut } = useAuth();
  const [pending, setPending] = useState(false);

  const handleSignOut = async (): Promise<void> => {
    setPending(true);
    trackSignOutClicked();
    posthog.reset();
    await signOut();
    router.replace("/login");
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={pending}
      className="rounded-md px-3 py-1.5 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-secondary hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
