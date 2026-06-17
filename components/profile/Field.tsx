import type { JSX, ReactNode } from "react";
import { inputClass, labelClass } from "@/components/ui/styles";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  icon?: ReactNode;
  error?: string;
};

export function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  disabled = false,
  icon,
  error,
}: Props): JSX.Element {
  return (
    <label className="flex flex-col gap-1.5">
      <span className={labelClass}>{label}</span>
      <span className="relative block">
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={inputClass}
        />
        {icon ? (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted">
            {icon}
          </span>
        ) : null}
      </span>
      {error ? (
        <span role="alert" className="text-xs text-error">
          {error}
        </span>
      ) : null}
    </label>
  );
}
