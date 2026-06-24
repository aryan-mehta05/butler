import type { JSX } from "react";
import { Pencil, Trash2 } from "lucide-react";

type Props = {
  title: string;
  // Secondary text shown after the title as "· {subtitle}".
  subtitle?: string;
  // Muted meta line below (e.g. a date range or tech list).
  meta?: string;
  onEdit: () => void;
  onDelete: () => void;
  deleting?: boolean;
  editLabel: string;
  deleteLabel: string;
};

// Generic compact card for a saved entry (role, education, project, leadership).
// Shared across every repeated-entry section so they render identically.
export function EntryCard({
  title,
  subtitle,
  meta,
  onEdit,
  onDelete,
  deleting = false,
  editLabel,
  deleteLabel,
}: Props): JSX.Element {
  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-lg border border-border p-4 transition-opacity ${
        deleting ? "opacity-50" : ""
      }`}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="truncate text-sm font-medium text-text-primary">
          {title}
          {subtitle ? (
            <span className="text-text-secondary"> · {subtitle}</span>
          ) : null}
        </p>
        {meta ? <p className="truncate text-xs text-text-muted">{meta}</p> : null}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onEdit}
          disabled={deleting}
          aria-label={editLabel}
          className="rounded-md p-2 text-text-secondary transition-colors hover:bg-surface-secondary hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={deleting}
          aria-label={deleteLabel}
          className="rounded-md p-2 text-text-secondary transition-colors hover:bg-surface-secondary hover:text-error disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
