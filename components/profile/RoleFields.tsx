import type { JSX } from "react";
import { Field } from "@/components/profile/Field";
import { MonthYearPicker } from "@/components/profile/MonthYearPicker";
import { inputClass, labelClass } from "@/components/ui/styles";

// Shape shared by work experience and leadership/volunteering entries.
type RoleLike = {
  location?: string;
  startDate: string;
  endDate: string;
  current: boolean;
  responsibilities: string;
};

type Props<T extends RoleLike> = {
  value: T;
  onChange: (next: T) => void;
  // The two text fields differ by name between work (company/title) and
  // leadership (organization/role) — supplied via keys + labels.
  primaryKey: keyof T & string;
  primaryLabel: string;
  primaryPlaceholder: string;
  secondaryKey: keyof T & string;
  secondaryLabel: string;
  secondaryPlaceholder: string;
  bulletsLabel: string;
  bulletsPlaceholder: string;
  currentLabel: string;
};

// Controlled form body for a role-like entry (dates + current + bullets), shared
// by work experience and leadership. Rendered inside EntryModal.
export function RoleFields<T extends RoleLike>({
  value,
  onChange,
  primaryKey,
  primaryLabel,
  primaryPlaceholder,
  secondaryKey,
  secondaryLabel,
  secondaryPlaceholder,
  bulletsLabel,
  bulletsPlaceholder,
  currentLabel,
}: Props<T>): JSX.Element {
  const patch = (partial: Partial<T>): void => onChange({ ...value, ...partial });
  const record = value as Record<string, unknown>;
  const primary = String(record[primaryKey] ?? "");
  const secondary = String(record[secondaryKey] ?? "");

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label={primaryLabel}
          value={primary}
          onChange={(next) => patch({ [primaryKey]: next } as Partial<T>)}
          placeholder={primaryPlaceholder}
        />
        <Field
          label={secondaryLabel}
          value={secondary}
          onChange={(next) => patch({ [secondaryKey]: next } as Partial<T>)}
          placeholder={secondaryPlaceholder}
        />
      </div>

      <Field
        label="Location (Optional)"
        value={value.location ?? ""}
        onChange={(next) => patch({ location: next } as Partial<T>)}
        placeholder="E.g. San Francisco, CA"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <MonthYearPicker
          label="Start Date"
          value={value.startDate}
          onChange={(next) => patch({ startDate: next } as Partial<T>)}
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
                  } as Partial<T>)
                }
                className="h-3.5 w-3.5 rounded border-border accent-accent"
              />
              {currentLabel}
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
              onChange={(next) => patch({ endDate: next } as Partial<T>)}
              placeholder="Select month"
            />
          )}
        </div>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className={labelClass}>{bulletsLabel}</span>
        <textarea
          value={value.responsibilities}
          onChange={(event) =>
            patch({ responsibilities: event.target.value } as Partial<T>)
          }
          rows={4}
          placeholder={bulletsPlaceholder}
          className={`${inputClass} resize-y`}
        />
        <span className="text-xs text-text-muted">
          One point per line — each line becomes a separate bullet.
        </span>
      </label>
    </div>
  );
}
