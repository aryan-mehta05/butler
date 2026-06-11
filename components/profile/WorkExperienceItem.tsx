import type { JSX } from "react";
import { Calendar, X } from "lucide-react";
import { Field } from "@/components/profile/Field";
import { inputClass, labelClass } from "@/components/ui/styles";
import type { WorkExperience } from "@/types";

type Props = {
  value: WorkExperience;
  onChange: (next: WorkExperience) => void;
  onRemove: () => void;
  canRemove: boolean;
};

const calendarIcon = <Calendar className="h-4 w-4" aria-hidden="true" />;

export function WorkExperienceItem({
  value,
  onChange,
  onRemove,
  canRemove,
}: Props): JSX.Element {
  const patch = (partial: Partial<WorkExperience>): void =>
    onChange({ ...value, ...partial });

  return (
    <div className="relative flex flex-col gap-4 rounded-lg border border-border p-4">
      {canRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove role"
          className="absolute right-3 top-3 text-text-muted transition-colors hover:text-error"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Company Name"
          value={value.company}
          onChange={(next) => patch({ company: next })}
          placeholder="E.g. Vercel"
        />
        <Field
          label="Job Title"
          value={value.title}
          onChange={(next) => patch({ title: next })}
          placeholder="E.g. Frontend Engineer"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Start Date"
          value={value.startDate}
          onChange={(next) => patch({ startDate: next })}
          placeholder="E.g. January 2022"
          icon={calendarIcon}
        />
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className={labelClass}>End Date</span>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary">
              <input
                type="checkbox"
                checked={value.current}
                onChange={(event) =>
                  patch({
                    current: event.target.checked,
                    endDate: event.target.checked ? "" : value.endDate,
                  })
                }
                className="h-3.5 w-3.5 rounded border-border accent-accent"
              />
              Currently working here
            </label>
          </div>
          <input
            type="text"
            value={value.current ? "" : value.endDate}
            onChange={(event) => patch({ endDate: event.target.value })}
            placeholder={value.current ? "Present" : "E.g. March 2024"}
            disabled={value.current}
            aria-label="End Date"
            className={inputClass}
          />
        </div>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className={labelClass}>Key Responsibilities</span>
        <textarea
          value={value.responsibilities}
          onChange={(event) => patch({ responsibilities: event.target.value })}
          rows={3}
          placeholder="Describe your impact, ownership, and notable results in this role."
          className={`${inputClass} resize-y`}
        />
      </label>
    </div>
  );
}
