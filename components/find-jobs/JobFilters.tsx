import type { JSX } from "react";
import { ChevronDown, Search } from "lucide-react";
import { inputClass } from "@/components/ui/styles";

// Compact dropdown styled like the mockup's filter/sort controls.
const selectClass =
  "appearance-none rounded-md border border-border bg-surface py-2 pl-3 pr-9 text-sm font-medium text-text-primary transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";

// Filter bar above the jobs list: a text filter plus the match filter and sort
// dropdowns. Mock UI — controls render and are selectable, but the actual
// filtering/sorting/pagination is feature 11.
export function JobFilters(): JSX.Element {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)] md:flex-row md:items-center">
      <span className="relative block flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
          aria-hidden="true"
        />
        <input
          type="text"
          placeholder="Filter by company or role..."
          aria-label="Filter by company or role"
          className={`${inputClass} pl-9`}
        />
      </span>

      <div className="flex items-center gap-3">
        <span className="relative block">
          <select
            defaultValue="all"
            aria-label="Filter by match"
            className={selectClass}
          >
            <option value="all">All Matches</option>
            <option value="high">High Match</option>
            <option value="low">Low Match</option>
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
        </span>

        <span className="relative block">
          <select
            defaultValue="score"
            aria-label="Sort jobs"
            className={selectClass}
          >
            <option value="score">Match Score</option>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
        </span>
      </div>
    </div>
  );
}
