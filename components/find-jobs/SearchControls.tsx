import type { JSX } from "react";
import { Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { inputClass, labelClass } from "@/components/ui/styles";

// Search card: Job Title + Location inputs and the Find Jobs button, with the
// post-search success banner below. Mock UI — inputs are native/uncontrolled and
// Find Jobs is inert; the search + banner are wired in feature 10.
export function SearchControls(): JSX.Element {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-end">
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
              placeholder="Remote, New York..."
              className={`${inputClass} pl-9`}
            />
          </span>
        </div>

        <Button
          variant="primary"
          icon={<Search className="h-4 w-4" aria-hidden="true" />}
        >
          Find Jobs
        </Button>
      </div>

      <div
        role="status"
        className="flex items-center gap-2 rounded-lg border border-success-light bg-success-lightest px-4 py-3 text-sm font-medium text-success-foreground"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        Found 8 jobs and saved 4 strong matches.
      </div>
    </Card>
  );
}
