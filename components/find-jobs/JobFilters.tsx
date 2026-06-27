"use client";

import { useState, type JSX, type ReactNode } from "react";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { inputClass, labelClass } from "@/components/ui/styles";
import type { AdzunaSort, EmploymentType } from "@/lib/adzuna";

// Match-tier client filter (operates on the matched rows in the pool).
export type MatchTier = "all" | "high" | "low";

// Best-effort experience-level filter (matched against the job title — Adzuna
// has no native seniority filter).
export type ExperienceLevel =
  | "any"
  | "intern"
  | "junior"
  | "mid"
  | "senior"
  | "lead";

// Every control on the board is a CLIENT-SIDE refinement now (11c) — the Adzuna
// query only takes title + location. These filter/sort the fetched pool in the
// browser; nothing here re-queries Adzuna.
export type ClientFilters = {
  text: string;
  sortBy: AdzunaSort;
  matchTier: MatchTier;
  experienceLevel: ExperienceLevel;
  remoteOnly: boolean;
  maxDaysOld: number; // 0 = any time
  salaryMin: number; // 0 = any
  employmentType: EmploymentType;
  excludeKeywords: string;
};

type Props = {
  filters: ClientFilters;
  onFilterChange: (patch: Partial<ClientFilters>) => void;
  onClearAll: () => void;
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

// A labeled full-width select for the advanced panel grid.
function LabeledSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  children: ReactNode;
}): JSX.Element {
  return (
    <div className="flex flex-col gap-1.5">
      <span className={labelClass}>{label}</span>
      <span className="relative block">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          className={`${selectClass} w-full`}
        >
          {children}
        </select>
        <Chevron />
      </span>
    </div>
  );
}

// Count active panel filters (excludes the always-visible text + sort controls)
// — drives the badge on the Filters toggle.
function countActive(f: ClientFilters): number {
  let count = 0;
  if (f.maxDaysOld > 0) count++;
  if (f.employmentType !== "any") count++;
  if (f.salaryMin > 0) count++;
  if (f.excludeKeywords.trim()) count++;
  if (f.matchTier !== "all") count++;
  if (f.experienceLevel !== "any") count++;
  if (f.remoteOnly) count++;
  return count;
}

// Filter bar above the jobs list (feature 11 / 11c). A slim always-visible row
// (text filter + sort + Filters toggle) over a collapsible advanced panel. EVERY
// control here refines the fetched pool IN-MEMORY — none re-query Adzuna (only the
// search title + location in SearchControls do that). Sort is a client-side sort.
export function JobFilters({
  filters,
  onFilterChange,
  onClearAll,
}: Props): JSX.Element {
  const [open, setOpen] = useState(false);
  const activeCount = countActive(filters);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)]">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <span className="relative block flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <input
            type="text"
            value={filters.text}
            onChange={(e) => onFilterChange({ text: e.target.value })}
            placeholder="Filter results by company or role..."
            aria-label="Filter results by company or role"
            className={`${inputClass} pl-9`}
          />
        </span>

        <div className="flex flex-wrap items-center gap-3">
          <span className="relative block">
            <select
              value={filters.sortBy}
              onChange={(e) =>
                onFilterChange({ sortBy: e.target.value as AdzunaSort })
              }
              aria-label="Sort jobs"
              className={selectClass}
            >
              <option value="date">Newest</option>
              <option value="relevance">Most relevant</option>
              <option value="salary">Highest salary</option>
            </select>
            <Chevron />
          </span>

          <Button
            type="button"
            variant="secondary"
            icon={<SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
          >
            Filters{activeCount > 0 ? ` · ${activeCount}` : ""}
          </Button>
        </div>
      </div>

      {open ? (
        <div className="flex flex-col gap-4 border-t border-border pt-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <LabeledSelect
              label="Date Posted"
              value={filters.maxDaysOld}
              onChange={(v) => onFilterChange({ maxDaysOld: Number(v) })}
            >
              <option value={0}>Any time</option>
              <option value={1}>Last 24 hours</option>
              <option value={3}>Last 3 days</option>
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
            </LabeledSelect>

            <LabeledSelect
              label="Employment Type"
              value={filters.employmentType}
              onChange={(v) =>
                onFilterChange({ employmentType: v as EmploymentType })
              }
            >
              <option value="any">Any type</option>
              <option value="full_time">Full-time</option>
              <option value="part_time">Part-time</option>
              <option value="contract">Contract</option>
              <option value="permanent">Permanent</option>
            </LabeledSelect>

            <LabeledSelect
              label="Minimum Salary"
              value={filters.salaryMin}
              onChange={(v) => onFilterChange({ salaryMin: Number(v) })}
            >
              <option value={0}>Any salary</option>
              <option value={40000}>$40k+</option>
              <option value={60000}>$60k+</option>
              <option value={80000}>$80k+</option>
              <option value={100000}>$100k+</option>
              <option value={120000}>$120k+</option>
              <option value={150000}>$150k+</option>
              <option value={200000}>$200k+</option>
            </LabeledSelect>

            <LabeledSelect
              label="Experience Level"
              value={filters.experienceLevel}
              onChange={(v) =>
                onFilterChange({ experienceLevel: v as ExperienceLevel })
              }
            >
              <option value="any">Any level</option>
              <option value="intern">Internship</option>
              <option value="junior">Entry / Junior</option>
              <option value="mid">Mid level</option>
              <option value="senior">Senior</option>
              <option value="lead">Lead / Principal</option>
            </LabeledSelect>

            <LabeledSelect
              label="Match Score"
              value={filters.matchTier}
              onChange={(v) => onFilterChange({ matchTier: v as MatchTier })}
            >
              <option value="all">All matches</option>
              <option value="high">Strong match</option>
              <option value="low">Weak match</option>
            </LabeledSelect>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="exclude-keywords" className={labelClass}>
                Exclude Keywords
              </label>
              <input
                id="exclude-keywords"
                type="text"
                value={filters.excludeKeywords}
                onChange={(e) =>
                  onFilterChange({ excludeKeywords: e.target.value })
                }
                placeholder="e.g. senior, clearance"
                className={inputClass}
              />
              <span className="text-xs text-text-muted">
                Hides results mentioning these words (comma-separated).
              </span>
            </div>

            <label className="flex cursor-pointer items-center gap-2 self-end text-sm text-text-secondary">
              <input
                type="checkbox"
                checked={filters.remoteOnly}
                onChange={(e) => onFilterChange({ remoteOnly: e.target.checked })}
                className="h-4 w-4 accent-accent"
              />
              Remote only
            </label>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearAll}
              disabled={activeCount === 0}
            >
              Clear all filters
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
