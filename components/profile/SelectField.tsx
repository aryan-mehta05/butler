import type { JSX } from "react";
import { ChevronDown } from "lucide-react";
import { inputClass, labelClass } from "@/components/ui/styles";
import type { SelectOption } from "@/types";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
};

export function SelectField({
  label,
  value,
  onChange,
  options,
}: Props): JSX.Element {
  return (
    <label className="flex flex-col gap-1.5">
      <span className={labelClass}>{label}</span>
      <span className="relative block">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${inputClass} appearance-none pr-9`}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
          aria-hidden="true"
        />
      </span>
    </label>
  );
}
