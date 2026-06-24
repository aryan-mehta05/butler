import type { JSX } from "react";
import { Field } from "@/components/profile/Field";
import { inputClass, labelClass } from "@/components/ui/styles";
import type { Project } from "@/types";

type Props = {
  value: Project;
  onChange: (next: Project) => void;
};

// Controlled form body for a single project. Rendered inside EntryModal.
export function ProjectFields({ value, onChange }: Props): JSX.Element {
  const patch = (partial: Partial<Project>): void =>
    onChange({ ...value, ...partial });

  return (
    <div className="flex flex-col gap-4">
      <Field
        label="Project Name"
        value={value.name}
        onChange={(next) => patch({ name: next })}
        placeholder="E.g. Butler — AI job agent"
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Technologies"
          value={value.technologies}
          onChange={(next) => patch({ technologies: next })}
          placeholder="E.g. Next.js, TypeScript, PostgreSQL"
        />
        <Field
          label="Link (Optional)"
          value={value.link}
          onChange={(next) => patch({ link: next })}
          placeholder="https://github.com/username/project"
        />
      </div>
      <label className="flex flex-col gap-1.5">
        <span className={labelClass}>Description</span>
        <textarea
          value={value.bullets}
          onChange={(event) => patch({ bullets: event.target.value })}
          rows={4}
          placeholder="What you built, the impact, and notable technical details."
          className={`${inputClass} resize-y`}
        />
        <span className="text-xs text-text-muted">
          One point per line — each line becomes a separate bullet.
        </span>
      </label>
    </div>
  );
}
