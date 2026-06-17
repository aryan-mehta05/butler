"use client";

import { useMemo, useRef, useState, type JSX } from "react";
import { ChevronDown, Search } from "lucide-react";
import { inputClass, labelClass } from "@/components/ui/styles";
import { useClickOutside } from "@/lib/useClickOutside";

const MAX_RENDERED = 60;

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  allowOther?: boolean;
  otherHelperText?: string;
  error?: string;
};

export function Combobox({
  label,
  value,
  onChange,
  options,
  placeholder = "Select…",
  allowOther = false,
  otherHelperText,
  error,
}: Props): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  // Free-text mode: explicitly chosen "Other", or a loaded value not in the list.
  const [otherMode, setOtherMode] = useState(
    () => allowOther && value !== "" && !options.includes(value),
  );

  useClickOutside(containerRef, () => setOpen(false), open);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = q
      ? options.filter((o) => o.toLowerCase().includes(q))
      : options;
    return matches.slice(0, MAX_RENDERED);
  }, [options, query]);

  if (otherMode) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className={labelClass}>{label}</span>
        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Type your institution"
          className={inputClass}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-text-muted">
            {otherHelperText ?? "Not in the list — type it manually."}
          </span>
          <button
            type="button"
            onClick={() => {
              setOtherMode(false);
              onChange("");
            }}
            className="text-xs font-medium text-accent transition-opacity hover:opacity-80"
          >
            Choose from list
          </button>
        </div>
        {error ? (
          <span role="alert" className="text-xs text-error">
            {error}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1.5">
      <span className={labelClass}>{label}</span>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`${inputClass} flex items-center justify-between gap-2 text-left`}
      >
        <span className={value ? "text-text-primary" : "text-text-muted"}>
          {value || placeholder}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
      </button>

      {open ? (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-md border border-border bg-surface shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)]">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search className="h-4 w-4 text-text-muted" aria-hidden="true" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search…"
              aria-label={`Search ${label}`}
              className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
            />
          </div>
          <ul className="max-h-60 overflow-y-auto py-1">
            {filtered.map((option) => (
              <li key={option}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`w-full px-3 py-2 text-left text-sm transition-colors hover:bg-surface-secondary ${
                    option === value
                      ? "font-medium text-accent"
                      : "text-text-primary"
                  }`}
                >
                  {option}
                </button>
              </li>
            ))}
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-text-muted">No matches</li>
            ) : null}
            {allowOther ? (
              <li className="border-t border-border">
                <button
                  type="button"
                  onClick={() => {
                    setOtherMode(true);
                    setOpen(false);
                    setQuery("");
                    onChange("");
                  }}
                  className="w-full px-3 py-2 text-left text-sm font-medium text-accent transition-colors hover:bg-surface-secondary"
                >
                  Other (enter manually)…
                </button>
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}

      {error ? (
        <span role="alert" className="text-xs text-error">
          {error}
        </span>
      ) : null}
    </div>
  );
}
