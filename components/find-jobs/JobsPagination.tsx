import type { JSX } from "react";
import { Button } from "@/components/ui/Button";

type Props = {
  from: number;
  to: number;
  total: number;
};

// Mock page tokens — real pagination (page count, current page, navigation) is
// feature 11. "…" marks a gap between page numbers.
const PAGES: (number | "…")[] = [1, 2, 3, "…", 8];
const CURRENT_PAGE = 1;

// Pagination footer for the jobs list. Rendered inside the table card. Buttons
// are inert in feature 09 (wired to real data + navigation in feature 11).
export function JobsPagination({ from, to, total }: Props): JSX.Element {
  return (
    <div className="flex flex-col gap-3 border-t border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-text-secondary">
        Showing <span className="font-medium text-text-primary">{from}</span> to{" "}
        <span className="font-medium text-text-primary">{to}</span> of{" "}
        <span className="font-medium text-text-primary">{total}</span> results
      </p>

      <div className="flex items-center gap-1.5">
        <Button variant="secondary" size="sm" disabled>
          Previous
        </Button>
        {PAGES.map((page, index) =>
          page === "…" ? (
            <span
              key={`gap-${index}`}
              className="px-2 text-sm text-text-muted"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <Button
              key={page}
              variant={page === CURRENT_PAGE ? "primary" : "secondary"}
              size="sm"
              aria-current={page === CURRENT_PAGE ? "page" : undefined}
            >
              {page}
            </Button>
          ),
        )}
        <Button variant="secondary" size="sm">
          Next
        </Button>
      </div>
    </div>
  );
}
