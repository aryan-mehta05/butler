"use client";

import type { JSX } from "react";
import { LogIn } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

type Props = {
  open: boolean;
  onReauth: () => void;
};

// Shown when an authenticated request fails because the session has timed out
// (no live token / a 401 from a protected route). Mimics the big-app pattern:
// instead of a dead-end "session expired" message, it gives the user a clear,
// single action to recover. Re-auth is the only path (the session is already
// gone), so Esc/backdrop close routes to login too (Modal's onClose === onReauth).
export function SessionExpiredModal({ open, onReauth }: Props): JSX.Element | null {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onReauth} title="Session expired">
      <div className="flex flex-col gap-5">
        <p className="text-sm leading-relaxed text-text-secondary">
          For your security, your session has timed out after a period of
          inactivity. Please sign in again to pick up where you left off — your
          saved profile and jobs are safe.
        </p>
        <Button
          variant="primary"
          size="block"
          fullWidth
          onClick={onReauth}
          icon={<LogIn className="h-4 w-4" aria-hidden="true" />}
        >
          Sign in again
        </Button>
      </div>
    </Modal>
  );
}
