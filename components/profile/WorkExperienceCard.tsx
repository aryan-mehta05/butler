import type { JSX } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { WorkExperience } from "@/types";

function shorten(value: string): string {
  const [month, year] = value.trim().split(/\s+/);
  return month && year ? `${month.slice(0, 3)} ${year}` : value;
}

function dateRange(role: WorkExperience): string {
  const start = role.startDate ? shorten(role.startDate) : "";
  const end = role.current ? "Present" : role.endDate ? shorten(role.endDate) : "";
  if (start && end) return `${start} – ${end}`;
  return start || end || "";
}

type Props = {
  role: WorkExperience;
  onEdit: () => void;
  onDelete: () => void;
  deleting?: boolean;
};

export function WorkExperienceCard({
  role,
  onEdit,
  onDelete,
  deleting = false,
}: Props): JSX.Element {
  const range = dateRange(role);

  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-lg border border-border p-4 transition-opacity ${
        deleting ? "opacity-50" : ""
      }`}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="truncate text-sm font-medium text-text-primary">
          {role.title || "Untitled role"}
          {role.company ? (
            <span className="text-text-secondary"> · {role.company}</span>
          ) : null}
        </p>
        {range ? <p className="text-xs text-text-muted">{range}</p> : null}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onEdit}
          disabled={deleting}
          aria-label="Edit role"
          className="rounded-md p-2 text-text-secondary transition-colors hover:bg-surface-secondary hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={deleting}
          aria-label="Delete role"
          className="rounded-md p-2 text-text-secondary transition-colors hover:bg-surface-secondary hover:text-error disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
