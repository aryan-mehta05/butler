"use client";

import { useState, type FormEvent, type JSX } from "react";
import { AlertCircle, Loader2, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { inputClass, labelClass } from "@/components/ui/styles";

export type SearchResult = { total: number; matched: number; strong: number };

type Props = {
  onSearch: (jobTitle: string, location: string) => void;
  loading: boolean;
  // Set after a completed search → shows the success banner.
  result: SearchResult | null;
  // Set when a search fails → shows the error banner.
  error: string | null;
  // "Match results to my resume" toggle (feature 10b). Default OFF — discovery is
  // a plain job board; matching is the opt-in, GPT-scored feature.
  matchEnabled: boolean;
  onMatchEnabledChange: (value: boolean) => void;
  // Optional initial job title (prefilled from the profile's job titles seeking).
  initialJobTitle?: string;
};

// Search card: Job Title + Location inputs and the Find Jobs button, with the
// post-search success/error banner below. Controlled client component — submits
// the search up to the parent view (feature 10). A job title is required; the
// location is optional.
export function SearchControls({
  onSearch,
  loading,
  result,
  error,
  matchEnabled,
  onMatchEnabledChange,
  initialJobTitle = "",
}: Props): JSX.Element {
  const [jobTitle, setJobTitle] = useState(initialJobTitle);
  const [location, setLocation] = useState("");

  const canSearch = jobTitle.trim().length > 0 && !loading;

  function handleSubmit(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    if (!canSearch) return;
    onSearch(jobTitle.trim(), location.trim());
  }

  return (
    <Card className="flex flex-col gap-4">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 md:flex-row md:items-end"
      >
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor="job-title" className={labelClass}>
            Job Title
          </label>
          <span className="relative block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <input
              id="job-title"
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Frontend Engineer"
              className={`${inputClass} pl-9`}
            />
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor="location" className={labelClass}>
            Location
          </label>
          <span className="relative block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <input
              id="location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Remote, New York..."
              className={`${inputClass} pl-9`}
            />
          </span>
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={!canSearch}
          icon={
            loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )
          }
        >
          {loading ? "Finding jobs…" : "Find Jobs"}
        </Button>
      </form>

      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-text-secondary">
        <input
          type="checkbox"
          checked={matchEnabled}
          onChange={(e) => onMatchEnabledChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-accent"
        />
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>
            <span className="font-medium text-text-primary">
              Match results to my resume
            </span>{" "}
            — score each job against your profile (uses AI). Leave off to browse
            the latest jobs, then match the ones you like.
          </span>
        </span>
      </label>

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm font-medium text-error"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      ) : result ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-success-light bg-success-lightest px-4 py-3 text-sm font-medium text-success-foreground"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Found {result.total} job{result.total === 1 ? "" : "s"}
          {result.matched > 0
            ? ` and matched ${result.matched} to your resume (${result.strong} strong).`
            : "."}
        </div>
      ) : null}
    </Card>
  );
}
