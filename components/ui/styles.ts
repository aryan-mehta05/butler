// Shared class strings for the in-app form system. Field, SelectField,
// TagInput, and the entry form bodies (RoleFields/ProjectFields/EducationFields)
// all render the same input/label look — keep that single source here so the
// styling never drifts between them.

export const labelClass =
  "text-xs font-medium uppercase tracking-wide text-text-secondary";

export const inputClass =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary transition-colors placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent disabled:cursor-not-allowed disabled:bg-surface-secondary disabled:text-text-secondary";
