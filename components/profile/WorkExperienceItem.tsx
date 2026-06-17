import type { JSX } from "react";
import { Field } from "@/components/profile/Field";
import { MonthYearPicker } from "@/components/profile/MonthYearPicker";
import { inputClass, labelClass } from "@/components/ui/styles";
import type { WorkExperience } from "@/types";

type Props = {
  value: WorkExperience;
  onChange: (next: WorkExperience) => void;
};

// Controlled form for a single role. Rendered inside the work-experience modal;
// the modal owns the Cancel/Save footer and the draft lifecycle.
export function WorkExperienceItem({ value, onChange }: Props): JSX.Element {
  const patch = (partial: Partial<WorkExperience>): void =>
    onChange({ ...value, ...partial });

  return (
    <div className="flex flex-col gap-4">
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
        <MonthYearPicker
          label="Start Date"
          value={value.startDate}
          onChange={(next) => patch({ startDate: next })}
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
          {value.current ? (
            <div className="w-full rounded-md border border-border bg-surface-secondary px-3 py-2 text-sm text-text-muted">
              Present
            </div>
          ) : (
            <MonthYearPicker
              label=""
              value={value.endDate}
              onChange={(next) => patch({ endDate: next })}
              placeholder="Select month"
            />
          )}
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
