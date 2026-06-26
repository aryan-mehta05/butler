"use client";

import type { JSX } from "react";
import { ChevronDown, Search } from "lucide-react";
import { inputClass } from "@/components/ui/styles";
import type { AdzunaSort } from "@/lib/adzuna";

// Match-tier client filter (operates on the current page's matched rows).
export type MatchTier = "all" | "high" | "low";

type Props = {
  // Client-side refinements (filter/sort the current page in-memory):
  text: string;
  onTextChange: (value: string) => void;
  matchTier: MatchTier;
  onMatchTierChange: (value: MatchTier) => void;
  // Server-side filters (re-query Adzuna, reset to page 1):
  maxDaysOld: number; // 0 = any time
  onMaxDaysOldChange: (value: number) => void;
  sortBy: AdzunaSort;
  onSortByChange: (value: AdzunaSort) => void;
  disabled?: boolean;
};

// Compact dropdown styled like the mockup's filter/sort controls.
const selectClass =
  "appearance-none rounded-md border border-border bg-surface py-2 pl-3 pr-9 text-sm font-medium text-text-primary transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent disabled:cursor-not-allowed disabled:opacity-60";

function Chevron(): JSX.Element {
  return (
    <ChevronDown
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
      aria-hidden="true"
    />
  );
}

// Filter bar above the jobs list (feature 10b — wired). Two tiers:
//   • Client refinements (text filter, match tier) — filter the current page.
//   • Server filters (Date Posted → max_days_old, Sort → sort_by) — refetch.
// The full LinkedIn-style suite (salary, distance, job type) is feature 11 — this
// bar is prop-driven so each new control is a one-line add.
export function JobFilters({
  text,
  onTextChange,
  matchTier,
  onMatchTierChange,
  maxDaysOld,
  onMaxDaysOldChange,
  sortBy,
  onSortByChange,
  disabled = false,
}: Props): JSX.Element {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)] md:flex-row md:items-center">
      <span className="relative block flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
          aria-hidden="true"
        />
        <input
          type="text"
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder="Filter results by company or role..."
          aria-label="Filter results by company or role"
          className={`${inputClass} pl-9`}
        />
      </span>

      <div className="flex flex-wrap items-center gap-3">
        <span className="relative block">
          <select
            value={maxDaysOld}
            onChange={(e) => onMaxDaysOldChange(Number(e.target.value))}
            aria-label="Filter by date posted"
            disabled={disabled}
            className={selectClass}
          >
            <option value={0}>Any time</option>
            <option value={1}>Last 24 hours</option>
            <option value={3}>Last 3 days</option>
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
          </select>
          <Chevron />
        </span>

        <span className="relative block">
          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as AdzunaSort)}
            aria-label="Sort jobs"
            disabled={disabled}
            className={selectClass}
          >
            <option value="relevance">Most relevant</option>
            <option value="date">Newest</option>
            <option value="salary">Highest salary</option>
          </select>
          <Chevron />
        </span>

        <span className="relative block">
          <select
            value={matchTier}
            onChange={(e) => onMatchTierChange(e.target.value as MatchTier)}
            aria-label="Filter by match score"
            className={selectClass}
          >
            <option value="all">All matches</option>
            <option value="high">Strong match</option>
            <option value="low">Weak match</option>
          </select>
          <Chevron />
        </span>
      </div>
    </div>
  );
}
