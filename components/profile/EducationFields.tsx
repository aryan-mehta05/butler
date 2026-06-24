import type { JSX } from "react";
import { Field } from "@/components/profile/Field";
import { SelectField } from "@/components/profile/SelectField";
import { Combobox } from "@/components/ui/Combobox";
import { inputClass, labelClass } from "@/components/ui/styles";
import { DEGREE_OPTIONS } from "@/lib/options";
import { US_UNIVERSITIES } from "@/lib/universities";
import type { Education } from "@/types";

type Props = {
  value: Education;
  onChange: (next: Education) => void;
};

// Controlled form body for a single education entry. Rendered inside EntryModal.
export function EducationFields({ value, onChange }: Props): JSX.Element {
  const patch = (partial: Partial<Education>): void =>
    onChange({ ...value, ...partial });

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="Degree"
          value={value.degree}
          onChange={(next) => patch({ degree: next })}
          options={DEGREE_OPTIONS}
        />
        <Field
          label="Field of Study"
          value={value.field}
          onChange={(next) => patch({ field: next })}
          placeholder="E.g. Computer Science"
        />
        <Combobox
          label="Institution Name"
          value={value.institution}
          onChange={(next) => patch({ institution: next })}
          options={US_UNIVERSITIES}
          placeholder="Search universities…"
          allowOther
          otherHelperText="For a university outside the U.S., enter it manually."
        />
        <Field
          label="Location (Optional)"
          value={value.location ?? ""}
          onChange={(next) => patch({ location: next })}
          placeholder="E.g. Boston, MA"
        />
        <Field
          label="Graduation Year"
          value={value.graduationYear}
          onChange={(next) => patch({ graduationYear: next })}
          placeholder="YYYY"
        />
      </div>
      <label className="flex flex-col gap-1.5">
        <span className={labelClass}>Highlights (Optional)</span>
        <textarea
          value={value.highlights}
          onChange={(event) => patch({ highlights: event.target.value })}
          rows={3}
          placeholder="GPA, honors, relevant coursework, thesis…"
          className={`${inputClass} resize-y`}
        />
        <span className="text-xs text-text-muted">
          One point per line — each line becomes a separate bullet.
        </span>
      </label>
    </div>
  );
}
