import posthog from "posthog-js";

// Single home for CLIENT-side PostHog events (posthog-js). Event names and
// properties are the contract registered in context/code-standards.md — keep
// them in sync. Every component that captures a client event goes through a
// helper here, never posthog.capture() inline.
//
// distinct_id / userId is attached automatically by posthog.identify() in
// AuthProvider once a session resolves, so client events never pass userId.
//
// Server-side events (fired from agents / Server Actions) live in
// lib/posthog-server.ts and DO pass userId explicitly — there is no identify
// context on the server.

type OAuthProvider = "google" | "github";

export function trackSignInStarted(provider: OAuthProvider): void {
  posthog.capture("sign_in_started", { provider });
}

export function trackSignInError(provider: OAuthProvider, error: string): void {
  posthog.capture("sign_in_error", { provider, error });
}

export function trackSignInCompleted(): void {
  posthog.capture("sign_in_completed");
}

export function trackSignOutClicked(): void {
  posthog.capture("sign_out_clicked");
}

export function trackCtaClicked(label: string, location: string): void {
  posthog.capture("cta_clicked", { label, location });
}

export function trackNavClicked(item: string, href: string): void {
  posthog.capture("nav_clicked", { item, href });
}

export function trackHomepageSectionViewed(section: string): void {
  posthog.capture("homepage_section_viewed", { section });
}

// Product event — fired on the Find Jobs button click (a client interaction).
// The remaining product events (job_found, company_researched) fire from
// server-side code — see lib/posthog-server.ts. Stub: the Find Jobs feature is
// built in Phase 3.
export function trackJobSearchStarted(jobTitle: string, location: string): void {
  posthog.capture("job_search_started", { jobTitle, location });
}

// Product event — fired client-side after a profile save first reaches the
// complete state (feature 06). The save runs on the authenticated browser
// client (client-session model), so this is a client event; posthog.identify()
// in AuthProvider already attaches the userId.
export function trackProfileCompleted(): void {
  posthog.capture("profile_completed");
}
