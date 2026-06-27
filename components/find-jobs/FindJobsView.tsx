"use client";

import { useEffect, useRef, useState, type JSX } from "react";
import { Info } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { SearchControls, type SearchResult } from "@/components/find-jobs/SearchControls";
import {
  JobFilters,
  type ClientFilters,
  type ExperienceLevel,
} from "@/components/find-jobs/JobFilters";
import { JobsTable } from "@/components/find-jobs/JobsTable";
import { JobsPagination } from "@/components/find-jobs/JobsPagination";
import { SelectionBar } from "@/components/find-jobs/SelectionBar";
import { trackJobSearchStarted } from "@/lib/analytics";
import { discoveredToDisplay, matchJobs, searchJobs } from "@/lib/jobs";
import { emptyProfile, loadProfile } from "@/lib/profile";
import { MATCH_THRESHOLD } from "@/lib/utils";
import type { DiscoveredJob, EmploymentType } from "@/lib/adzuna";
import type { Job, ProfileFormState } from "@/types";

// Match route cap (one batched GPT call) — mirrors MAX_MATCH_JOBS in the route.
const MAX_MATCH_JOBS = 20;
const PER_PAGE = 20; // client-side pagination over the pool
const MAX_TITLES = 3; // pool fetch budget (mirrors the route)

const DEFAULT_FILTERS: ClientFilters = {
  text: "",
  sortBy: "date", // Newest first — the platform is about the latest openings
  matchTier: "all",
  experienceLevel: "any",
  remoteOnly: false,
  maxDaysOld: 0,
  salaryMin: 0,
  employmentType: "any",
  excludeKeywords: "",
};

// ── Client-side refinement helpers (operate on the fetched pool) ──────────────

const REMOTE_PATTERN = /\b(remote|work from home|wfh|anywhere|distributed)\b/;

// Experience level shapes the SEARCH (query expansion), not a client filter —
// Adzuna has no seniority filter and its 500-char snippet rarely states YoE, so a
// title-keyword filter was unreliable (entry/junior roles never showed). Selecting
// a level re-queries Adzuna with seniority-qualified variants of the primary title
// so those roles actually come back. "any" keeps the base titles (the multi-role
// initial load). (True YoE gating belongs on the job-details page, where the full
// posting is fetched — the list snippet doesn't carry it.)
function expandTitles(baseTitles: string[], level: ExperienceLevel): string[] {
  if (level === "any") return baseTitles;
  const primary = baseTitles[0]?.trim();
  if (!primary) return baseTitles;
  switch (level) {
    case "intern":
      return [`${primary} intern`, `intern ${primary}`, `${primary} internship`];
    case "junior":
      return [`junior ${primary}`, `entry level ${primary}`, `graduate ${primary}`];
    case "mid":
      return [primary, `mid level ${primary}`];
    case "senior":
      return [`senior ${primary}`, `staff ${primary}`, `lead ${primary}`];
    case "lead":
      return [`lead ${primary}`, `principal ${primary}`, `staff ${primary}`];
    default:
      return baseTitles;
  }
}

// Lightweight client relevance score: how well a job title matches the searched
// base title (exact > contains > word-overlap). Powers the "Most relevant" sort
// without an API call (the pool is fetched newest-first, so relevance is derived).
function relevanceScore(jobTitle: string, query: string): number {
  const t = jobTitle.toLowerCase();
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  if (t === q) return 100;
  if (t.includes(q)) return 80;
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;
  const hits = words.filter((w) => t.includes(w)).length;
  return (hits / words.length) * 60;
}

// Adzuna only gives us contract_type (→ DiscoveredJob.jobType), so this is best-
// effort; full_time/part_time signals are often absent. Unknown defaults to
// "fulltime" (the mapper's fallback), so a Full-time filter keeps most rows.
function matchesEmployment(jobType: string, type: EmploymentType): boolean {
  if (type === "any") return true;
  const t = jobType.toLowerCase();
  switch (type) {
    case "full_time":
      return /full|permanent/.test(t);
    case "part_time":
      return /part/.test(t);
    case "contract":
      return /contract|temporary|freelance/.test(t);
    case "permanent":
      return /permanent|full/.test(t);
    default:
      return true;
  }
}

// Lower bound of a formatted salary string ("$160k - $200k" → 160000). Null when
// no salary is available (those jobs are kept — a min-salary filter shouldn't
// hide every unpriced role).
function parseSalaryFloor(salary: string | null): number | null {
  if (!salary) return null;
  const match = salary.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(k)?/i);
  if (!match) return null;
  let n = Number(match[1]);
  if (Number.isNaN(n)) return null;
  if (match[2]) n *= 1000;
  return n;
}

function daysSince(iso: string | null): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return (Date.now() - t) / (1000 * 60 * 60 * 24);
}

// Apply every client filter to the pool, then sort. Returns the filtered+sorted
// DiscoveredJobs (the view slices these into pages + maps to display Jobs). Pure
// so both render and the match handlers can reuse it.
function filterAndSort(
  pool: DiscoveredJob[],
  scores: Record<string, number>,
  f: ClientFilters,
  primaryTitle: string,
): DiscoveredJob[] {
  const text = f.text.trim().toLowerCase();
  const excludeWords = f.excludeKeywords
    .split(",")
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);

  // Note: experience level is NOT filtered here — it shapes the search query
  // (expandTitles) instead. Employment type stays a best-effort client filter.
  const filtered = pool.filter((j) => {
    const score = scores[j.adzunaId] ?? null;

    if (text) {
      if (
        !j.company.toLowerCase().includes(text) &&
        !j.title.toLowerCase().includes(text)
      ) {
        return false;
      }
    }
    if (
      f.remoteOnly &&
      !REMOTE_PATTERN.test(`${j.location} ${j.title}`.toLowerCase())
    ) {
      return false;
    }
    if (f.maxDaysOld > 0) {
      const age = daysSince(j.createdAt);
      if (age != null && age > f.maxDaysOld) return false;
    }
    if (f.salaryMin > 0) {
      const floor = parseSalaryFloor(j.salary);
      if (floor != null && floor < f.salaryMin) return false;
    }
    if (!matchesEmployment(j.jobType, f.employmentType)) return false;
    if (excludeWords.length > 0) {
      const hay = `${j.title} ${j.aboutRole}`.toLowerCase();
      if (excludeWords.some((w) => hay.includes(w))) return false;
    }
    if (f.matchTier === "high") {
      return score != null && score >= MATCH_THRESHOLD;
    }
    if (f.matchTier === "low") {
      return score != null && score < MATCH_THRESHOLD;
    }
    return true;
  });

  if (f.sortBy === "salary") {
    return [...filtered].sort(
      (a, b) =>
        (parseSalaryFloor(b.salary) ?? 0) - (parseSalaryFloor(a.salary) ?? 0),
    );
  }
  if (f.sortBy === "relevance") {
    return [...filtered].sort(
      (a, b) =>
        relevanceScore(b.title, primaryTitle) -
        relevanceScore(a.title, primaryTitle),
    );
  }
  // "date" (default) — newest first by Adzuna `created`.
  return [...filtered].sort(
    (a, b) =>
      (Date.parse(b.createdAt ?? "") || 0) - (Date.parse(a.createdAt ?? "") || 0),
  );
}

// ── Profile → initial seed ────────────────────────────────────────────────────

const SALARY_PRESETS = [200000, 150000, 120000, 100000, 80000, 60000, 40000];

function snapSalary(n: number): number {
  for (const preset of SALARY_PRESETS) if (n >= preset) return preset;
  return 0;
}

function parseSalaryExpectation(value: string): number {
  if (!value) return 0;
  const match = value.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(k)?/i);
  if (!match) return 0;
  let n = Number(match[1]);
  if (Number.isNaN(n)) return 0;
  if (match[2]) n *= 1000;
  else if (n < 1000) n *= 1000; // "120" → 120k (annual salaries aren't < 1000)
  return snapSalary(Math.round(n));
}

// The user's roles, current/resume title first, deduped, capped to the pool budget.
function profileTitles(form: ProfileFormState): string[] {
  const ordered = [
    form.currentTitle,
    ...form.jobTitlesSeeking.split(","),
  ].map((t) => t.trim());
  const seen = new Set<string>();
  const titles: string[] = [];
  for (const t of ordered) {
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    titles.push(t);
    if (titles.length >= MAX_TITLES) break;
  }
  return titles;
}

// Stateful container for the Find Jobs job board (feature 11c). The Adzuna query
// uses ONLY the job title(s) + location; the result is a ~150-job POOL that is
// filtered, sorted, and paginated entirely client-side. On first open the board
// fetches jobs for ALL the user's roles and seeds salary/remote/location from the
// profile (experience level + employment type are left "Any" — Adzuna doesn't
// label them, so auto-applying them would wrongly empty the list).
export function FindJobsView(): JSX.Element {
  const { user, markSessionExpired } = useAuth();

  const [profile, setProfile] = useState<ProfileFormState | null>(null);
  const [initialJobTitle, setInitialJobTitle] = useState("");
  const [seededFromProfile, setSeededFromProfile] = useState(false);
  const didInit = useRef(false);

  // The fetched pool (title + location only) + merged match scores.
  const [pool, setPool] = useState<DiscoveredJob[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [count, setCount] = useState(0);

  // The base search inputs that produced the pool (pre-expansion) — kept so an
  // Experience Level change can re-query, and to score the "Most relevant" sort.
  const [searchTitles, setSearchTitles] = useState<string[]>([]);
  const [searchLocation, setSearchLocation] = useState("");

  // Client-side filters/sort + pagination.
  const [filters, setFilters] = useState<ClientFilters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);

  // Matching + selection.
  const [matchEnabled, setMatchEnabled] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Status.
  const [loading, setLoading] = useState(false);
  const [matching, setMatching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Score a set of discovered jobs and merge the scores in.
  async function matchPage(
    jobs: DiscoveredJob[],
    context: { jobTitle: string; location: string },
  ): Promise<Record<string, number>> {
    if (!user || jobs.length === 0) return {};
    const profileToSend = profile ?? emptyProfile(user.email ?? "");
    const res = await matchJobs(jobs, profileToSend, context);
    if (res.expired) {
      markSessionExpired();
      return {};
    }
    if (res.error) {
      setError(res.error);
      return {};
    }
    setScores((prev) => ({ ...prev, ...res.scores }));
    return res.scores;
  }

  // Fetch the pool for the given base titles + location (the only thing that hits
  // Adzuna). `level` shapes the query via expandTitles (seniority variants). Then,
  // if the match toggle is on, score the first visible page.
  async function runSearch(
    baseTitles: string[],
    location: string,
    level: ExperienceLevel,
  ): Promise<void> {
    setLoading(true);
    setError(null);
    setResult(null);
    setSelectedIds(new Set());
    setPage(1);
    setSearchTitles(baseTitles);
    setSearchLocation(location);

    const res = await searchJobs({
      titles: expandTitles(baseTitles, level),
      location,
    });

    if (res.expired) {
      markSessionExpired();
      setLoading(false);
      return;
    }
    if (res.error) {
      setError(res.error);
      setLoading(false);
      return;
    }

    setPool(res.discovered);
    setScores({});
    setCount(res.count);

    let pageScores: Record<string, number> = {};
    if (matchEnabled) {
      const primary = baseTitles[0] ?? "";
      const firstPage = filterAndSort(res.discovered, {}, filters, primary).slice(
        0,
        PER_PAGE,
      );
      pageScores = await matchPage(firstPage, {
        jobTitle: primary,
        location,
      });
    }

    const strong = Object.values(pageScores).filter(
      (s) => s >= MATCH_THRESHOLD,
    ).length;
    setResult({
      total: res.count,
      matched: Object.keys(pageScores).length,
      strong,
    });
    setLoading(false);
  }

  // Load the profile on mount → seed filters + run the initial multi-role search.
  useEffect(() => {
    if (!user || didInit.current) return;
    let active = true;
    const email = user.email ?? "";
    void loadProfile(user.id, email).then((res) => {
      if (!active || didInit.current) return;
      didInit.current = true;
      const form = res.form ?? emptyProfile(email);
      setProfile(form);

      const titles = profileTitles(form);
      const seededLocation =
        form.location.trim() ||
        form.preferredLocations.split(",")[0]?.trim() ||
        "";
      setInitialJobTitle(titles[0] ?? "");
      // Seed salary + remote ONLY (not experience/employment — Adzuna can't label
      // those, so auto-applying them would wrongly empty the list).
      setFilters((prev) => ({
        ...prev,
        salaryMin: parseSalaryExpectation(form.salaryExpectation),
        remoteOnly: form.remotePreference === "remote",
      }));

      if (titles.length > 0) {
        setHasSearched(true);
        setSeededFromProfile(true);
        // Experience not seeded (11c) → "any" = the multi-role base query.
        void runSearch(titles, seededLocation, "any");
      }
    });
    return () => {
      active = false;
    };
    // One-shot init (guarded by didInit); runSearch/filters are intentionally
    // not deps — re-running would re-fetch the pool on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Manual search → a single typed title (still fetched as a pool, 3 pages deep),
  // honoring the current experience level for query expansion.
  function handleSearch(jobTitle: string, location: string): void {
    trackJobSearchStarted(jobTitle, location);
    setSeededFromProfile(false);
    void runSearch([jobTitle], location, filters.experienceLevel);
  }

  // Filter change. Experience Level shapes the SEARCH → re-query Adzuna with the
  // expanded titles. Every other filter refines the pool in memory (no re-fetch).
  function handleFilterChange(patch: Partial<ClientFilters>): void {
    setFilters((prev) => ({ ...prev, ...patch }));
    setSeededFromProfile(false);
    setPage(1);
    if (
      "experienceLevel" in patch &&
      patch.experienceLevel !== undefined &&
      searchTitles.length > 0
    ) {
      void runSearch(searchTitles, searchLocation, patch.experienceLevel);
    }
  }

  function handleClearAllFilters(): void {
    const hadExperience = filters.experienceLevel !== "any";
    // Keep the current sort; reset every filter.
    setFilters((prev) => ({ ...DEFAULT_FILTERS, sortBy: prev.sortBy }));
    setSeededFromProfile(false);
    setPage(1);
    // If an experience query-expansion was active, re-query back to the base titles.
    if (hadExperience && searchTitles.length > 0) {
      void runSearch(searchTitles, searchLocation, "any");
    }
  }

  function buildResult(pageScores: Record<string, number>): void {
    const strong = Object.values(pageScores).filter(
      (s) => s >= MATCH_THRESHOLD,
    ).length;
    setResult({
      total: count,
      matched: Object.keys(pageScores).length,
      strong,
    });
  }

  // Derive the filtered + sorted pool, then the current page's display rows.
  const visible = filterAndSort(pool, scores, filters, searchTitles[0] ?? "");
  const pageStart = (page - 1) * PER_PAGE;
  const pageDiscovered = visible.slice(pageStart, pageStart + PER_PAGE);
  const pageJobs: Job[] = pageDiscovered.map((j) => ({
    ...discoveredToDisplay(j),
    matchScore: scores[j.adzunaId] ?? null,
  }));

  function handleMatchEnabledChange(value: boolean): void {
    setMatchEnabled(value);
    // Turning it on with results shown → score the current visible page now.
    if (value && pageDiscovered.length > 0) {
      setMatching(true);
      void matchPage(pageDiscovered, {
        jobTitle: initialJobTitle,
        location: "",
      }).then((pageScores) => {
        buildResult(pageScores);
        setMatching(false);
      });
    }
  }

  function handleMatchSelected(): void {
    const subset = pool
      .filter((j) => selectedIds.has(j.adzunaId))
      .slice(0, MAX_MATCH_JOBS);
    if (subset.length === 0) return;
    setMatching(true);
    void matchPage(subset, { jobTitle: initialJobTitle, location: "" }).then(
      (pageScores) => {
        buildResult(pageScores);
        setSelectedIds(new Set());
        setMatching(false);
      },
    );
  }

  function toggleSelect(id: string): void {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const allSelected =
    pageJobs.length > 0 && pageJobs.every((j) => selectedIds.has(j.id));

  function toggleSelectAll(): void {
    setSelectedIds((prev) => {
      if (pageJobs.length > 0 && pageJobs.every((j) => prev.has(j.id))) {
        return new Set();
      }
      return new Set(pageJobs.map((j) => j.id));
    });
  }

  const emptyMessage = loading
    ? "Searching…"
    : !hasSearched
      ? "Search for a job title above to see the latest roles."
      : pool.length === 0
        ? "No jobs found. Try a different title or location."
        : "No jobs match your filters. Try clearing or relaxing them.";

  const showSelectionBar = selectedIds.size > 0;

  return (
    <div className="flex flex-col gap-6">
      <SearchControls
        key={initialJobTitle || "default"}
        initialJobTitle={initialJobTitle}
        onSearch={handleSearch}
        loading={loading}
        result={result}
        error={error}
        matchEnabled={matchEnabled}
        onMatchEnabledChange={handleMatchEnabledChange}
      />

      {seededFromProfile ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-info-light bg-info-lightest px-4 py-3 text-sm text-info-foreground"
        >
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Showing jobs for your roles, with filters from your profile
            preferences. Edit the search or filters to refine — or update them on
            your <span className="font-medium">Profile</span> page.
          </span>
        </div>
      ) : null}

      <JobFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearAll={handleClearAllFilters}
      />
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)]">
        {showSelectionBar ? (
          <SelectionBar
            count={selectedIds.size}
            max={MAX_MATCH_JOBS}
            matching={matching}
            onMatch={handleMatchSelected}
            onClear={() => setSelectedIds(new Set())}
          />
        ) : null}
        <JobsTable
          jobs={pageJobs}
          emptyMessage={emptyMessage}
          selectable={pool.length > 0}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          allSelected={allSelected}
          onToggleSelectAll={toggleSelectAll}
          selectionDisabled={loading || matching}
        />
        <JobsPagination
          page={page}
          perPage={PER_PAGE}
          total={visible.length}
          onPageChange={setPage}
        />
      </div>
      <p className="text-center text-xs text-text-muted">Jobs by Adzuna</p>
    </div>
  );
}
