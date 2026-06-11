"use client";

import { useState, type JSX } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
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
    <Button
      variant="ghost"
      size="sm"
      type="button"
      onClick={handleSignOut}
      disabled={pending}
    >
      {pending ? "Signing out…" : "Sign out"}
    </Button>
  );
}
