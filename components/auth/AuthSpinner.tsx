import type { JSX } from "react";

type Props = {
  label?: string;
};

export function AuthSpinner({ label }: Props): JSX.Element {
  return (
    <div
      role="status"
      aria-label={label ?? "Loading"}
      className="flex flex-col items-center gap-3"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-accent" />
      {label ? <p className="text-sm text-text-secondary">{label}</p> : null}
    </div>
  );
}
