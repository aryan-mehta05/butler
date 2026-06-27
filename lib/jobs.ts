import { getSessionToken, insforge } from "@/lib/insforge-client";
import { relativeTime } from "@/lib/format-dates";
import type { DiscoveredJob } from "@/lib/adzuna";
import type { Job, JobSource } from "@/types";

// ── Find Jobs data access (feature 10b, client) ──────────────────────────────
// The Find Jobs page is a job board: discovery is EPHEMERAL (cheap Adzuna fetch,
// no DB writes, no GPT), matching is an OPT-IN agent action that scores + PERSISTS
// the chosen jobs. This module is the client boundary for both:
//   - searchJobs: authenticated discovery (a page of Adzuna results + total count)
//   - matchJobs : authenticated scoring + persist-on-action (returns scores)
//   - loadJobs  : read previously-matched jobs (kept for a future Matched view)

export type { DiscoveredJob };

// The only inputs that hit Adzuna (11c): the job title(s) + location. Everything
// else (sort + all filters) is applied client-side over the returned pool in the
// view. `titles` is the user's roles for the initial multi-role load, or a single
// typed title for a manual search.
export type JobFilters = {
  titles: string[];
  location: string;
};

// Map a discovered (ephemeral) Adzuna job to a display Job. Not matched yet, so
// matchScore is null; postedAt comes from Adzuna `created`.
export function discoveredToDisplay(job: DiscoveredJob): Job {
  return {
    id: job.adzunaId,
    company: job.company || "Unknown",
    title: job.title,
    location: job.location,
    salary: job.salary ?? "—",
    matchScore: null,
    source: job.source,
    postedAt: job.createdAt ? relativeTime(job.createdAt) : "—",
  };
}

// The subset of a persisted `jobs` row the list needs.
type JobRow = {
  id: string;
  adzuna_id: string | null;
  company: string | null;
  title: string | null;
  location: string | null;
  salary: string | null;
  match_score: number | null;
  source: string | null;
  posted_at: string | null;
  found_at: string | null;
};

// Map a persisted DB row to a display Job.
export function toDisplayJob(row: JobRow): Job {
  return {
    id: row.id,
    company: row.company ?? "Unknown",
    title: row.title ?? "",
    location: row.location ?? "",
    salary: row.salary ?? "—",
    matchScore: row.match_score,
    source: (row.source === "url" ? "url" : "search") as JobSource,
    postedAt: row.posted_at ? relativeTime(row.posted_at) : "—",
    foundAt: row.found_at ? relativeTime(row.found_at) : undefined,
  };
}

export type SearchResult = {
  jobs: Job[];
  discovered: DiscoveredJob[]; // the raw pool (needed to filter + match client-side)
  count: number; // pool size (the client filters + paginates this in memory)
  error: string | null;
  // True when the request failed because the session is gone (no live token, or
  // the route returned 401) — the view triggers the re-auth flow instead of an
  // inline error.
  expired: boolean;
};

const EMPTY_SEARCH: Omit<SearchResult, "error" | "expired"> = {
  jobs: [],
  discovered: [],
  count: 0,
};

// Authenticated, ephemeral discovery. Sends the bearer token; the route rejects
// unauthenticated calls. No GPT, no DB writes server-side.
export async function searchJobs(filters: JobFilters): Promise<SearchResult> {
  const token = await getSessionToken();
  if (!token) {
    return {
      ...EMPTY_SEARCH,
      error: "Your session has expired. Please sign in again.",
      expired: true,
    };
  }

  try {
    const response = await fetch("/api/jobs/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(filters),
    });

    const json = (await response.json().catch(() => null)) as {
      data?: { jobs?: DiscoveredJob[]; count?: number };
      error?: string;
    } | null;

    if (response.status === 401) {
      return {
        ...EMPTY_SEARCH,
        error: json?.error ?? "Your session has expired. Please sign in again.",
        expired: true,
      };
    }

    if (!response.ok || !json?.data) {
      return {
        ...EMPTY_SEARCH,
        error: json?.error ?? "Could not complete the search. Please try again.",
        expired: false,
      };
    }

    const discovered = json.data.jobs ?? [];
    return {
      jobs: discovered.map(discoveredToDisplay),
      discovered,
      count: json.data.count ?? discovered.length,
      error: null,
      expired: false,
    };
  } catch (err: unknown) {
    console.error("[lib/jobs/search]", err);
    return {
      ...EMPTY_SEARCH,
      error: "Could not complete the search. Please try again.",
      expired: false,
    };
  }
}

// A scored job as returned by the match route (a persisted row, keyed for merge).
type MatchedRow = JobRow & {
  match_reason: string | null;
};

export type MatchResult = {
  // matchScore by adzuna_id, to merge into the displayed board.
  scores: Record<string, number>;
  error: string | null;
  expired: boolean;
};

// Authenticated opt-in matching. Sends the discovered jobs (≤20) + profile; the
// route GPT-scores them and PERSISTS them (upsert by adzuna_id). Returns the
// scores to merge into the board. `context` carries the search title/location.
export async function matchJobs(
  discovered: DiscoveredJob[],
  profile: unknown,
  context: { jobTitle: string; location: string },
): Promise<MatchResult> {
  if (discovered.length === 0) return { scores: {}, error: null, expired: false };

  const token = await getSessionToken();
  if (!token) {
    return {
      scores: {},
      error: "Your session has expired. Please sign in again.",
      expired: true,
    };
  }

  try {
    const response = await fetch("/api/agent/match", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ jobs: discovered, profile, context }),
    });

    const json = (await response.json().catch(() => null)) as {
      data?: { jobs?: MatchedRow[] };
      error?: string;
    } | null;

    if (response.status === 401) {
      return {
        scores: {},
        error: json?.error ?? "Your session has expired. Please sign in again.",
        expired: true,
      };
    }

    if (!response.ok || !json?.data) {
      return {
        scores: {},
        error: json?.error ?? "Could not match these jobs. Please try again.",
        expired: false,
      };
    }

    const scores: Record<string, number> = {};
    for (const row of json.data.jobs ?? []) {
      if (row.adzuna_id != null && row.match_score != null) {
        scores[row.adzuna_id] = row.match_score;
      }
    }
    return { scores, error: null, expired: false };
  } catch (err: unknown) {
    console.error("[lib/jobs/match]", err);
    return {
      scores: {},
      error: "Could not match these jobs. Please try again.",
      expired: false,
    };
  }
}

// Read the user's previously-matched jobs (newest first). Not used on the live
// board (feature 10b); kept for a future Matched/Saved view.
const MAX_LOADED_JOBS = 50;

export async function loadJobs(
  userId: string,
): Promise<{ jobs: Job[]; error: string | null }> {
  try {
    const { data, error } = await insforge.database
      .from("jobs")
      .select(
        "id,adzuna_id,company,title,location,salary,match_score,source,posted_at,found_at",
      )
      .eq("user_id", userId)
      .order("found_at", { ascending: false })
      .limit(MAX_LOADED_JOBS);

    if (error) {
      console.error("[lib/jobs/load]", error);
      return { jobs: [], error: "Could not load your jobs." };
    }

    const rows = (data ?? []) as JobRow[];
    return { jobs: rows.map(toDisplayJob), error: null };
  } catch (err: unknown) {
    console.error("[lib/jobs/load]", err);
    return { jobs: [], error: "Could not load your jobs." };
  }
}
