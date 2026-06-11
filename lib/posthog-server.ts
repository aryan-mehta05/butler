import { PostHog } from "posthog-node";

// SERVER-side PostHog (posthog-node) for events fired from agents and Server
// Actions, where there is no posthog.identify() context. Every server event
// passes the user's id as both distinctId and a userId property, and the client
// must be shut down so the event actually flushes (Next.js functions are
// short-lived). Client-side events live in lib/analytics.ts instead.
//
// Event names + properties are the contract registered in code-standards.md.

function createPostHogServer(): PostHog {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (!token || !host) {
    throw new Error(
      "Missing NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN or NEXT_PUBLIC_POSTHOG_HOST",
    );
  }
  return new PostHog(token, {
    host,
    flushAt: 1,
    flushInterval: 0,
  });
}

async function captureServer(
  userId: string,
  event: string,
  properties: Record<string, unknown>,
): Promise<void> {
  const posthog = createPostHogServer();
  try {
    posthog.capture({
      distinctId: userId,
      event,
      properties: { userId, ...properties },
    });
  } finally {
    await posthog.shutdown();
  }
}

// Product event stubs — call from the server-side handlers as each feature
// lands. job_found: per saved job during Adzuna discovery (Phase 3, agent).
// profile_completed: from the saveProfile Server Action (Phase 2).
// company_researched: after the research agent writes the dossier (Phase 4).

export async function trackJobFound(
  userId: string,
  source: string,
  matchScore: number,
): Promise<void> {
  await captureServer(userId, "job_found", { source, matchScore });
}

export async function trackProfileCompleted(userId: string): Promise<void> {
  await captureServer(userId, "profile_completed", {});
}

export async function trackCompanyResearched(
  userId: string,
  jobId: string,
  company: string,
): Promise<void> {
  await captureServer(userId, "company_researched", { jobId, company });
}
