"use client";

import { useEffect, useState, type JSX } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { SearchControls, type SearchResult } from "@/components/find-jobs/SearchControls";
import { JobFilters, type MatchTier } from "@/components/find-jobs/JobFilters";
import { JobsTable } from "@/components/find-jobs/JobsTable";
import { JobsPagination } from "@/components/find-jobs/JobsPagination";
import { trackJobSearchStarted } from "@/lib/analytics";
import { discoveredToDisplay, matchJobs, searchJobs } from "@/lib/jobs";
import { emptyProfile, loadProfile } from "@/lib/profile";
import { MATCH_THRESHOLD } from "@/lib/utils";
import type { AdzunaSort, DiscoveredJob } from "@/lib/adzuna";
import type { Job, ProfileFormState } from "@/types";

type ActiveQuery = { jobTitle: string; location: string };

// Stateful container for the Find Jobs job board (feature 10b). Discovery is
// ephemeral + cheap (Adzuna only); matching is opt-in (the toggle / per page).
// Server-side controls (query, date posted, sort, page) refetch; client-side
// refinements (text, match tier) filter the current page in memory.
export function FindJobsView(): JSX.Element {
  const { user } = useAuth();

  const [profile, setProfile] = useState<ProfileFormState | null>(null);
  const [initialJobTitle, setInitialJobTitle] = useState("");

  // Active server-side search state.
  const [activeQuery, setActiveQuery] = useState<ActiveQuery | null>(null);
  const [maxDaysOld, setMaxDaysOld] = useState(0);
  const [sortBy, setSortBy] = useState<AdzunaSort>("relevance");
  const [page, setPage] = useState(1);

  // Results.
  const [discovered, setDiscovered] = useState<DiscoveredJob[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [count, setCount] = useState(0);
  const [perPage, setPerPage] = useState(20);

  // Matching toggle + client refinements.
  const [matchEnabled, setMatchEnabled] = useState(false);
  const [text, setText] = useState("");
  const [matchTier, setMatchTier] = useState<MatchTier>("all");

  // Status.
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load the profile on mount (to send for matching + prefill the job title).
  useEffect(() => {
    if (!user) return;
    let active = true;
    const email = user.email ?? "";
    void loadProfile(user.id, email).then((res) => {
      if (!active) return;
      const form = res.form ?? emptyProfile(email);
      setProfile(form);
      const firstTitle = form.jobTitlesSeeking.split(",")[0]?.trim() ?? "";
      if (firstTitle) setInitialJobTitle(firstTitle);
    });
    return () => {
      active = false;
    };
  }, [user]);

  // Score a page of discovered jobs and merge the scores in. Returns the scores
  // so the caller can build the result banner.
  async function matchPage(
    jobs: DiscoveredJob[],
    query: ActiveQuery,
  ): Promise<Record<string, number>> {
    if (!user || jobs.length === 0) return {};
    const profileToSend = profile ?? emptyProfile(user.email ?? "");
    const res = await matchJobs(jobs, profileToSend, query);
    if (res.error) {
      setError(res.error);
      return {};
    }
    setScores((prev) => ({ ...prev, ...res.scores }));
    return res.scores;
  }

  // The single fetch path: discovery (always) + matching (when enabled).
  async function runSearch(
    query: ActiveQuery,
    nextPage: number,
    days: number,
    sort: AdzunaSort,
  ): Promise<void> {
    setLoading(true);
    setError(null);
    setResult(null);

    const res = await searchJobs({
      jobTitle: query.jobTitle,
      location: query.location,
      page: nextPage,
      maxDaysOld: days || undefined,
      sortBy: sort,
    });

    if (res.error) {
      setError(res.error);
      setLoading(false);
      return;
    }

    setDiscovered(res.discovered);
    setScores({});
    setCount(res.count);
    setPerPage(res.perPage);
    setPage(res.page);

    let pageScores: Record<string, number> = {};
    if (matchEnabled) {
      pageScores = await matchPage(res.discovered, query);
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

  function handleSearch(jobTitle: string, location: string): void {
    trackJobSearchStarted(jobTitle, location);
    const query = { jobTitle, location };
    setActiveQuery(query);
    setHasSearched(true);
    void runSearch(query, 1, maxDaysOld, sortBy);
  }

  function handleMaxDaysOldChange(value: number): void {
    setMaxDaysOld(value);
    if (activeQuery) void runSearch(activeQuery, 1, value, sortBy);
  }

  function handleSortByChange(value: AdzunaSort): void {
    setSortBy(value);
    if (activeQuery) void runSearch(activeQuery, 1, maxDaysOld, value);
  }

  function handlePageChange(nextPage: number): void {
    if (activeQuery) void runSearch(activeQuery, nextPage, maxDaysOld, sortBy);
  }

  function handleMatchEnabledChange(value: boolean): void {
    setMatchEnabled(value);
    // Turning it on with results already shown → score the current page now.
    if (value && activeQuery && discovered.length > 0) {
      setLoading(true);
      void matchPage(discovered, activeQuery).then((pageScores) => {
        const strong = Object.values(pageScores).filter(
          (s) => s >= MATCH_THRESHOLD,
        ).length;
        setResult({
          total: count,
          matched: Object.keys(pageScores).length,
          strong,
        });
        setLoading(false);
      });
    }
  }

  // Build display jobs from discovered + merged scores, then apply client filters.
  const allJobs: Job[] = discovered.map((j) => ({
    ...discoveredToDisplay(j),
    matchScore: scores[j.adzunaId] ?? null,
  }));

  const filtered = allJobs.filter((job) => {
    if (text.trim()) {
      const q = text.trim().toLowerCase();
      if (
        !job.company.toLowerCase().includes(q) &&
        !job.title.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    if (matchTier === "high") {
      return job.matchScore != null && job.matchScore >= MATCH_THRESHOLD;
    }
    if (matchTier === "low") {
      return job.matchScore != null && job.matchScore < MATCH_THRESHOLD;
    }
    return true;
  });

  const emptyMessage = loading
    ? "Searching…"
    : !hasSearched
      ? "Search for a job title above to see the latest roles."
      : "No jobs found. Try a different title, location, or date range.";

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
      <JobFilters
        text={text}
        onTextChange={setText}
        matchTier={matchTier}
        onMatchTierChange={setMatchTier}
        maxDaysOld={maxDaysOld}
        onMaxDaysOldChange={handleMaxDaysOldChange}
        sortBy={sortBy}
        onSortByChange={handleSortByChange}
        disabled={loading}
      />
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)]">
        <JobsTable jobs={filtered} emptyMessage={emptyMessage} />
        <JobsPagination
          page={page}
          perPage={perPage}
          total={count}
          onPageChange={handlePageChange}
        />
      </div>
      <p className="text-center text-xs text-text-muted">Jobs by Adzuna</p>
    </div>
  );
}
