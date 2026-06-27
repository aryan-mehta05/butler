import type { JSX } from "react";
import { Building2 } from "lucide-react";
import { labelClass } from "@/components/ui/styles";
import { MatchScoreBar } from "@/components/find-jobs/MatchScoreBar";
import type { Job, JobSource } from "@/types";

type Props = {
  jobs: Job[];
  // Shown in place of rows when there are no jobs (initial load / empty result).
  emptyMessage?: string;
  // Row selection for bulk match (feature 11). When `selectable`, a leading
  // checkbox column is rendered; the view owns the selected set + handlers.
  selectable?: boolean;
  selectedIds?: Set<string>;
  onToggleSelect?: (id: string) => void;
  allSelected?: boolean;
  onToggleSelectAll?: () => void;
  selectionDisabled?: boolean;
};

const SOURCE_STYLES: Record<JobSource, { label: string; className: string }> = {
  search: { label: "Search", className: "bg-accent-muted text-accent" },
  url: { label: "URL", className: "bg-surface-secondary text-text-secondary" },
};

const thClass = `${labelClass} whitespace-nowrap px-6 py-3 text-left`;

// The jobs list table. Rows get a hover state (the row → details navigation is
// feature 12). The card shell + pagination footer are composed by the page.
export function JobsTable({
  jobs,
  emptyMessage = "No jobs yet. Search above to discover roles matched to your profile.",
  selectable = false,
  selectedIds,
  onToggleSelect,
  allSelected = false,
  onToggleSelectAll,
  selectionDisabled = false,
}: Props): JSX.Element {
  const colSpan = selectable ? 7 : 6;
  return (
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="border-b border-border bg-surface-secondary">
          {selectable ? (
            <th className={`${thClass} w-px`}>
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => onToggleSelectAll?.()}
                disabled={selectionDisabled || jobs.length === 0}
                aria-label="Select all jobs on this page"
                className="h-4 w-4 accent-accent align-middle"
              />
            </th>
          ) : null}
          <th className={thClass}>Company</th>
          <th className={thClass}>Role</th>
          <th className={thClass}>Match Score</th>
          <th className={thClass}>Salary Est.</th>
          <th className={thClass}>Source</th>
          <th className={thClass}>Date Posted</th>
        </tr>
      </thead>
      <tbody>
        {jobs.length === 0 ? (
          <tr>
            <td
              colSpan={colSpan}
              className="px-6 py-12 text-center text-sm text-text-muted"
            >
              {emptyMessage}
            </td>
          </tr>
        ) : null}
        {jobs.map((job) => {
          const source = SOURCE_STYLES[job.source];
          const checked = selectedIds?.has(job.id) ?? false;
          return (
            <tr
              key={job.id}
              className="border-b border-border transition-colors last:border-b-0 hover:bg-surface-secondary"
            >
              {selectable ? (
                <td className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleSelect?.(job.id)}
                    disabled={selectionDisabled}
                    aria-label={`Select ${job.title} at ${job.company}`}
                    className="h-4 w-4 accent-accent align-middle"
                  />
                </td>
              ) : null}
              <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-surface-secondary">
                    <Building2
                      className="h-4 w-4 text-text-muted"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-sm font-semibold text-text-primary">
                    {job.company}
                  </span>
                </div>
              </td>
              <td className="px-6 py-4 text-sm text-text-primary">
                {job.title}
              </td>
              <td className="px-6 py-4">
                {job.matchScore == null ? (
                  <span className="text-sm text-text-muted">—</span>
                ) : (
                  <MatchScoreBar score={job.matchScore} />
                )}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-text-secondary">
                {job.salary}
              </td>
              <td className="px-6 py-4">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${source.className}`}
                >
                  {source.label}
                </span>
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-text-muted">
                {job.postedAt}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
