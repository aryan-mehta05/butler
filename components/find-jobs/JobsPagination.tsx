import type { JSX } from "react";
import { Button } from "@/components/ui/Button";

type Props = {
  page: number; // 1-based current page
  perPage: number;
  total: number; // Adzuna total count
  onPageChange: (page: number) => void;
};

// Build a compact page-token list around the current page: 1 … p-1 p p+1 … last.
function pageTokens(page: number, lastPage: number): (number | "…")[] {
  if (lastPage <= 7) {
    return Array.from({ length: lastPage }, (_, i) => i + 1);
  }
  const tokens: (number | "…")[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(lastPage - 1, page + 1);
  if (start > 2) tokens.push("…");
  for (let p = start; p <= end; p++) tokens.push(p);
  if (end < lastPage - 1) tokens.push("…");
  tokens.push(lastPage);
  return tokens;
}

// Pagination footer for the jobs list (feature 10b — real Adzuna paging). Renders
// inside the table card. Page numbers + Prev/Next call onPageChange to refetch.
export function JobsPagination({
  page,
  perPage,
  total,
  onPageChange,
}: Props): JSX.Element | null {
  if (total <= 0) return null;

  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const from = (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);
  const tokens = pageTokens(page, lastPage);

  return (
    <div className="flex flex-col gap-3 border-t border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-text-secondary">
        Showing <span className="font-medium text-text-primary">{from}</span> to{" "}
        <span className="font-medium text-text-primary">{to}</span> of{" "}
        <span className="font-medium text-text-primary">{total}</span> results
      </p>

      <div className="flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        {tokens.map((token, index) =>
          token === "…" ? (
            <span
              key={`gap-${index}`}
              className="px-2 text-sm text-text-muted"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <Button
              key={token}
              variant={token === page ? "primary" : "secondary"}
              size="sm"
              aria-current={token === page ? "page" : undefined}
              onClick={() => onPageChange(token)}
            >
              {token}
            </Button>
          ),
        )}
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= lastPage}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
