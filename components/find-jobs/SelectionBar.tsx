"use client";

import type { JSX } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";

type Props = {
  count: number; // number of selected jobs
  max: number; // cap (one batched GPT call)
  matching: boolean;
  onMatch: () => void;
  onClear: () => void;
};

// Bulk-match action bar (feature 11). Rendered inside the table card header when
// at least one job is selected. "Match selected" reuses POST /api/agent/match
// with the chosen subset (no backend change). Shown only when count > 0.
export function SelectionBar({
  count,
  max,
  matching,
  onMatch,
  onClear,
}: Props): JSX.Element {
  const overLimit = count > max;
  return (
    <div className="flex flex-col gap-2 border-b border-border bg-surface-secondary px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-sm font-medium text-text-primary">
        {count} job{count === 1 ? "" : "s"} selected
        {overLimit ? (
          <span className="ml-2 font-normal text-error">
            Select up to {max} to match at once.
          </span>
        ) : null}
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClear}
          disabled={matching}
        >
          Clear
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={onMatch}
          disabled={matching || overLimit}
          icon={
            matching ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )
          }
        >
          {matching ? "Matching…" : `Match ${count} selected`}
        </Button>
      </div>
    </div>
  );
}
