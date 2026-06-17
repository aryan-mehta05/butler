"use client";

import { useMemo, useRef, useState, type JSX } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { inputClass, labelClass } from "@/components/ui/styles";
import { useClickOutside } from "@/lib/useClickOutside";

const MAX_RENDERED = 60;

type Props = {
  label: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
};

export function MultiSelect({
  label,
  options,
  selected,
  onChange,
  placeholder = "Select…",
}: Props): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useClickOutside(containerRef, () => setOpen(false), open);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return options
      .filter((o) => !selected.includes(o))
      .filter((o) => (q ? o.toLowerCase().includes(q) : true))
      .slice(0, MAX_RENDERED);
  }, [options, selected, query]);

  const add = (option: string): void => {
    if (!selected.includes(option)) onChange([...selected, option]);
    setQuery("");
  };

  const remove = (option: string): void =>
    onChange(selected.filter((item) => item !== option));

  return (
    <div className="flex flex-col gap-2">
      <span className={labelClass}>{label}</span>

      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`${inputClass} flex items-center justify-between gap-2 text-left`}
        >
          <span className="text-text-muted">{placeholder}</span>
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
                    onClick={() => add(option)}
                    className="w-full px-3 py-2 text-left text-sm text-text-primary transition-colors hover:bg-surface-secondary"
                  >
                    {option}
                  </button>
                </li>
              ))}
              {filtered.length === 0 ? (
                <li className="px-3 py-2 text-sm text-text-muted">
                  No matches
                </li>
              ) : null}
            </ul>
          </div>
        ) : null}
      </div>

      {selected.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {selected.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-secondary px-3 py-1 text-xs font-medium text-text-dark"
            >
              {item}
              <button
                type="button"
                onClick={() => remove(item)}
                aria-label={`Remove ${item}`}
                className="text-text-muted transition-colors hover:text-text-primary"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
