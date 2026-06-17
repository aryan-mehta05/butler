"use client";

import { useRef, useState, type JSX } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { inputClass, labelClass } from "@/components/ui/styles";
import { useClickOutside } from "@/lib/useClickOutside";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parseValue(value: string): { month: number; year: number } | null {
  const [monthName, yearStr] = value.trim().split(/\s+/);
  const month = MONTHS.indexOf(monthName);
  const year = Number.parseInt(yearStr, 10);
  if (month === -1 || Number.isNaN(year)) return null;
  return { month, year };
}

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
};

export function MonthYearPicker({
  label,
  value,
  onChange,
  disabled = false,
  placeholder = "Select month",
}: Props): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const parsed = parseValue(value);
  const [viewYear, setViewYear] = useState<number>(
    parsed?.year ?? new Date().getFullYear(),
  );

  useClickOutside(containerRef, () => setOpen(false), open);

  const select = (monthIndex: number): void => {
    onChange(`${MONTHS[monthIndex]} ${viewYear}`);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1.5">
      {label ? <span className={labelClass}>{label}</span> : null}
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (parsed) setViewYear(parsed.year);
          setOpen((v) => !v);
        }}
        className={`${inputClass} flex items-center justify-between gap-2 text-left`}
      >
        <span className={value ? "text-text-primary" : "text-text-muted"}>
          {value || placeholder}
        </span>
        <Calendar className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
      </button>

      {open && !disabled ? (
        <div className="absolute left-0 top-full z-20 mt-1 w-64 rounded-md border border-border bg-surface p-3 shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)]">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewYear((y) => y - 1)}
              aria-label="Previous year"
              className="rounded-md p-1 text-text-secondary transition-colors hover:bg-surface-secondary hover:text-text-primary"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="text-sm font-semibold text-text-primary">
              {viewYear}
            </span>
            <button
              type="button"
              onClick={() => setViewYear((y) => y + 1)}
              aria-label="Next year"
              className="rounded-md p-1 text-text-secondary transition-colors hover:bg-surface-secondary hover:text-text-primary"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {MONTHS.map((month, index) => {
              const isSelected =
                parsed?.month === index && parsed?.year === viewYear;
              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => select(index)}
                  className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-accent text-accent-foreground"
                      : "text-text-primary hover:bg-surface-secondary"
                  }`}
                >
                  {month.slice(0, 3)}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
