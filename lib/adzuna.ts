import "server-only";

// ── Adzuna job search (feature 10 / 10b) ─────────────────────────────────────
// Thin wrapper over the Adzuna search API. Server-only: the app_id/app_key are
// secrets that must never reach the browser — the discovery route is the proxy
// that hides them. See context/library-docs.md → Adzuna for the project rules:
//   - always filter category=it-jobs
//   - omit `where` entirely when location is empty
//   - source is always 'search' for these jobs (handled by the caller)
//
// Discovery is EPHEMERAL: this module only fetches + maps Adzuna results; nothing
// is persisted here. Persistence happens on-action in the match route (upsert by
// adzuna_id). Pagination + filters are server-side (Adzuna re-queries per page).

// One Adzuna search result (the subset we consume). Adzuna returns more fields;
// these are the ones discovery + matching + persistence need.
export type AdzunaJob = {
  id: string;
  title: string;
  company: { display_name: string };
  location: { display_name: string };
  description: string; // snippet only — not the full posting
  redirect_url: string; // Adzuna tracking URL → the real listing
  salary_min?: number;
  salary_max?: number;
  salary_is_predicted?: "0" | "1";
  contract_type?: string;
  created?: string; // ISO date string — when the job was POSTED on Adzuna
  category?: { tag: string; label: string };
};

export type AdzunaCountry = "us" | "gb" | "au" | "ca";

// Adzuna sort modes we expose. (Adzuna also supports "hybrid"/"default".)
export type AdzunaSort = "relevance" | "date" | "salary";

// A discovered job, mapped from Adzuna for the client. This is the ephemeral
// shape the discovery route returns and the match route receives back (so it can
// persist without re-fetching Adzuna). `adzunaId` is the natural dedup key.
export type DiscoveredJob = {
  adzunaId: string;
  title: string;
  company: string;
  location: string;
  salary: string | null;
  jobType: string;
  source: "search";
  sourceUrl: string;
  aboutRole: string;
  createdAt: string | null; // Adzuna `created` — the posted date
};

export type SearchFilters = {
  jobTitle: string;
  location: string;
  country?: AdzunaCountry;
  page?: number;
  resultsPerPage?: number;
  maxDaysOld?: number; // Adzuna max_days_old — "posted within N days"
  sortBy?: AdzunaSort;
  // Provisioned for feature 11's full filter suite (one-line adds here +
  // matching controls in JobFilters): salaryMin, distance, full_time,
  // part_time, contract, permanent.
};

// Best-effort country detection from a free-text location. Defaults to 'us'.
export function detectCountry(location: string): AdzunaCountry {
  const l = location.toLowerCase();
  if (
    /\b(uk|united kingdom|england|scotland|wales|london|manchester)\b/.test(l)
  ) {
    return "gb";
  }
  if (/\b(australia|sydney|melbourne|brisbane|perth)\b/.test(l)) return "au";
  if (/\b(canada|toronto|vancouver|montreal|ottawa|calgary)\b/.test(l)) {
    return "ca";
  }
  return "us";
}

// Format Adzuna's numeric salary range into the display string we store
// ("$160k - $200k"), or null when no salary is available.
export function formatSalary(job: AdzunaJob): string | null {
  if (!job.salary_min) return null;
  const min = Math.round(job.salary_min / 1000);
  const max = job.salary_max ? Math.round(job.salary_max / 1000) : min;
  return `$${min}k - $${max}k`;
}

// Map a raw Adzuna result to the ephemeral DiscoveredJob the client/board uses.
export function toDiscoveredJob(job: AdzunaJob): DiscoveredJob {
  return {
    adzunaId: String(job.id),
    title: job.title ?? "",
    company: job.company?.display_name ?? "Unknown",
    location: job.location?.display_name ?? "",
    salary: formatSalary(job),
    jobType: job.contract_type ?? "fulltime",
    source: "search",
    sourceUrl: job.redirect_url ?? "",
    aboutRole: job.description ?? "",
    createdAt: job.created ?? null,
  };
}

// Search Adzuna for IT jobs (one page). Returns the page's results + Adzuna's
// total `count` (for pagination). Throws on a non-OK response.
export async function searchJobs(
  filters: SearchFilters,
): Promise<{ jobs: DiscoveredJob[]; count: number }> {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) {
    throw new Error("Missing ADZUNA_APP_ID or ADZUNA_APP_KEY");
  }

  const {
    jobTitle,
    location,
    country = "us",
    page = 1,
    resultsPerPage = 20,
    maxDaysOld,
    sortBy,
  } = filters;

  const params = new URLSearchParams({
    app_id: appId,
    app_key: appKey,
    what: jobTitle,
    category: "it-jobs", // always filter to IT jobs
    results_per_page: String(resultsPerPage),
    "content-type": "application/json",
  });
  // Only add `where` when a location was provided — never send it empty.
  if (location.trim()) params.set("where", location.trim());
  if (maxDaysOld && maxDaysOld > 0) {
    params.set("max_days_old", String(maxDaysOld));
  }
  if (sortBy) params.set("sort_by", sortBy);

  // Adzuna paginates by page number in the path: /search/{page}.
  const safePage = Math.max(1, Math.floor(page));
  const response = await fetch(
    `https://api.adzuna.com/v1/api/jobs/${country}/search/${safePage}?${params.toString()}`,
  );

  if (!response.ok) {
    throw new Error(`Adzuna API error: ${response.status}`);
  }

  const data = (await response.json()) as {
    results?: AdzunaJob[];
    count?: number;
  };
  const results = data.results ?? [];
  return {
    jobs: results.map(toDiscoveredJob),
    count: typeof data.count === "number" ? data.count : results.length,
  };
}
