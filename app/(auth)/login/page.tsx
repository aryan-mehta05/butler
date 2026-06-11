"use client";

import { Suspense, useEffect, useState, type JSX } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { insforge } from "@/lib/insforge-client";
import { useAuth } from "@/components/auth/AuthProvider";
import { AuthSpinner } from "@/components/auth/AuthSpinner";
import { trackSignInError, trackSignInStarted } from "@/lib/analytics";
import posthog from "posthog-js";

type OAuthProvider = "google" | "github";

export default function LoginPage(): JSX.Element {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-background p-6">
      <Suspense fallback={<AuthSpinner />}>
        <LoginCard />
      </Suspense>
    </main>
  );
}

function LoginCard(): JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useAuth();
  const [pending, setPending] = useState<OAuthProvider | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authed") router.replace("/dashboard");
  }, [status, router]);

  const handleOAuth = async (provider: OAuthProvider): Promise<void> => {
    setActionError(null);
    setPending(provider);
    trackSignInStarted(provider);
    try {
      const { error: oauthError } = await insforge.auth.signInWithOAuth(
        provider,
        { redirectTo: `${window.location.origin}/auth/callback` },
      );
      if (oauthError) {
        console.error("[login/oauth]", oauthError);
        trackSignInError(provider, oauthError.message);
        setActionError("Could not start sign-in. Please try again.");
        setPending(null);
      }
    } catch (err: unknown) {
      console.error("[login/oauth]", err);
      trackSignInError(provider, err instanceof Error ? err.message : String(err));
      posthog.captureException(err);
      setActionError("Could not start sign-in. Please try again.");
      setPending(null);
    }
  };

  const error =
    actionError ??
    (searchParams.get("error")
      ? "Sign-in didn't complete. Please try again."
      : null);

  return (
    <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-border bg-surface shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)] md:grid-cols-2">
      <section className="relative flex flex-col justify-between gap-12 bg-[radial-gradient(60%_55%_at_15%_15%,var(--color-accent-light),transparent),radial-gradient(55%_50%_at_85%_70%,var(--color-info-light),transparent)] p-10 md:border-r md:border-border md:p-12">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-dark">
          <ShieldCheckIcon />
          OAuth secured by InsForge
        </span>

        <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-text-primary sm:text-5xl">
          Sign in and let the agent prep your next application.
        </h1>

        <div className="flex flex-col gap-6">
          <p className="max-w-md text-base text-text-secondary">
            Connect with Google or GitHub to start building your profile,
            matching jobs, and creating tailored application materials.
          </p>
          <p className="text-sm text-text-muted">
            New users are routed to profile setup after sign-in.
          </p>
        </div>
      </section>

      <section className="flex flex-col justify-center gap-2 p-10 md:p-12">
        <p className="text-sm text-text-secondary">Welcome to</p>
        <p className="text-3xl font-bold tracking-tight text-text-primary">
          JobPilot
        </p>
        <p className="mt-1 text-sm text-text-secondary">
          Choose your preferred provider to continue.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => handleOAuth("google")}
            disabled={pending !== null}
            className="inline-flex w-full items-center justify-center gap-3 rounded-md border border-border bg-surface px-4 py-3 text-sm font-medium text-text-primary transition-colors hover:bg-surface-secondary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <GlobeIcon />
            {pending === "google" ? "Redirecting…" : "Continue with Google"}
          </button>

          <button
            type="button"
            onClick={() => handleOAuth("github")}
            disabled={pending !== null}
            className="inline-flex w-full items-center justify-center gap-3 rounded-md border border-border bg-surface px-4 py-3 text-sm font-medium text-text-primary transition-colors hover:bg-surface-secondary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <GitBranchIcon />
            {pending === "github" ? "Redirecting…" : "Continue with GitHub"}
          </button>
        </div>

        {error ? (
          <p role="alert" className="mt-4 text-center text-xs text-error">
            {error}
          </p>
        ) : null}
      </section>
    </div>
  );
}

function ShieldCheckIcon(): JSX.Element {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-4 w-4 text-accent"
    >
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function GlobeIcon(): JSX.Element {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-5 w-5 text-accent"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

function GitBranchIcon(): JSX.Element {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-5 w-5 text-text-primary"
    >
      <line x1="6" x2="6" y1="3" y2="15" />
      <circle cx="18" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M18 9a9 9 0 0 1-9 9" />
    </svg>
  );
}
