import "server-only";

// ── Adzuna job search (feature 10 / 10b / 11c) ───────────────────────────────
// Thin wrapper over the Adzuna search API. Server-only: the app_id/app_key are
// secrets that must never reach the browser — the discovery route is the proxy
// that hides them. See context/library-docs.md → Adzuna for the project rules:
//   - always filter category=it-jobs (product scope, not a user filter)
//   - omit `where` entirely when location is empty
//   - source is always 'search' for these jobs (handled by the caller)
//
// Discovery is EPHEMERAL: this module only fetches + maps Adzuna results; nothing
// is persisted here. Persistence happens on-action in the match route (upsert by
// adzuna_id).
//
// FILTER MODEL (11c): the Adzuna URL carries ONLY the job title + location. Every
// user-facing filter and sort is applied CLIENT-SIDE over the fetched pool — never
// in the API URL. `searchJobsPool` builds a ~150-job pool (≈3 calls) across the
// user's roles so the client has enough to filter/sort/paginate locally.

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

// Client-side sort modes (these no longer hit Adzuna — the board sorts the pool
// in the browser). Kept here as the shared sort vocabulary.
export type AdzunaSort = "relevance" | "date" | "salary";

// Employment type — used only by the CLIENT-SIDE employment filter now (Adzuna
// is queried with title + location only). "any" applies no filter.
export type EmploymentType =
  | "any"
  | "full_time"
  | "part_time"
  | "contract"
  | "permanent";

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

// The Adzuna query carries ONLY the job title + location (+ the product's fixed
// category=it-jobs scope). All user-facing filters/sort happen client-side over
// the fetched pool — never in the API URL (feature 11c).
export type SearchFilters = {
  jobTitle: string;
  location: string;
  country?: AdzunaCountry;
  page?: number;
  resultsPerPage?: number;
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

// Only surface openings from the last two weeks — the platform is about the
// latest jobs (applied to every Adzuna call, alongside sort_by=date).
const MAX_DAYS_OLD = 14;

// Search Adzuna for IT jobs (one page, newest first, ≤MAX_DAYS_OLD old). Returns
// the page's results + Adzuna's total `count`. Throws on a non-OK response.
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
    resultsPerPage = 50,
  } = filters;

  const params = new URLSearchParams({
    app_id: appId,
    app_key: appKey,
    what: jobTitle,
    category: "it-jobs", // always filter to IT jobs (product scope, not a user filter)
    results_per_page: String(resultsPerPage),
    // Platform freshness baselines (NOT user filters): only the latest openings,
    // newest first — so the pool contains the freshest jobs (Adzuna defaults to
    // relevance, which buries hours-old postings under older "more relevant" ones).
    max_days_old: String(MAX_DAYS_OLD),
    sort_by: "date",
    "content-type": "application/json",
  });
  // Only add `where` when a location was provided — never send it empty.
  if (location.trim()) params.set("where", location.trim());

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

// Budget for building the client-side pool: at most this many Adzuna calls per
// search, yielding ~150 jobs (PER_PAGE 50 × 3). The client filters/sorts/paginates
// this pool — so it needs enough variety that profile filters don't empty it.
const POOL_CALL_BUDGET = 3;
const MAX_POOL_TITLES = 3;
const MAX_POOL_JOBS = 150;

// Build the client-side pool across the user's roles. One Adzuna call per page per
// title, distributed within POOL_CALL_BUDGET (1 title → 3 pages; 2 → 1 each; 3 → 1
// each). Results are merged + deduped by adzunaId and trimmed to MAX_POOL_JOBS. A
// single failed call never sinks the pool — its jobs are just absent. `count` is
// the pool size (the jobs we actually hold; the client paginates the pool).
export async function searchJobsPool(
  titles: string[],
  location: string,
  country: AdzunaCountry,
): Promise<{ jobs: DiscoveredJob[]; count: number }> {
  const cleanTitles = titles
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, MAX_POOL_TITLES);
  if (cleanTitles.length === 0) return { jobs: [], count: 0 };

  const pagesPerTitle = Math.max(
    1,
    Math.floor(POOL_CALL_BUDGET / cleanTitles.length),
  );

  // One fetch task per (title, page) pair.
  const tasks: Promise<DiscoveredJob[]>[] = [];
  for (const jobTitle of cleanTitles) {
    for (let page = 1; page <= pagesPerTitle; page++) {
      tasks.push(
        searchJobs({ jobTitle, location, country, page, resultsPerPage: 50 })
          .then((res) => res.jobs)
          .catch((err: unknown) => {
            console.error("[lib/adzuna/searchJobsPool]", err);
            return [];
          }),
      );
    }
  }

  const batches = await Promise.all(tasks);

  // Merge + dedupe by adzunaId (the same job can surface under multiple titles).
  const seen = new Set<string>();
  const pool: DiscoveredJob[] = [];
  for (const batch of batches) {
    for (const job of batch) {
      if (seen.has(job.adzunaId)) continue;
      seen.add(job.adzunaId);
      pool.push(job);
      if (pool.length >= MAX_POOL_JOBS) break;
    }
    if (pool.length >= MAX_POOL_JOBS) break;
  }

  return { jobs: pool, count: pool.length };
}
