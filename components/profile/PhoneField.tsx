"use client";

import { useMemo, useRef, useState, type JSX } from "react";
import { ChevronDown, Search } from "lucide-react";
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumber,
  type CountryCode,
} from "libphonenumber-js";
import { inputClass, labelClass } from "@/components/ui/styles";
import { useClickOutside } from "@/lib/useClickOutside";

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function flagEmoji(code: string): string {
  return code
    .toUpperCase()
    .replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));
}

type Country = {
  code: CountryCode;
  name: string;
  dialCode: string;
  flag: string;
};

const COUNTRIES: Country[] = getCountries()
  .map((code) => ({
    code,
    name: regionNames.of(code) ?? code,
    dialCode: getCountryCallingCode(code),
    flag: flagEmoji(code),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const DEFAULT_COUNTRY: CountryCode = "US";

function formatNational(country: CountryCode, digits: string): string {
  return new AsYouType(country).input(digits);
}

function toE164(country: CountryCode, digits: string): string {
  if (!digits) return "";
  const typed = new AsYouType(country);
  typed.input(digits);
  return typed.getNumber()?.number ?? `+${getCountryCallingCode(country)}${digits}`;
}

function parseInitial(value: string): { country: CountryCode; display: string } {
  if (value) {
    try {
      const parsed = parsePhoneNumber(value);
      if (parsed?.country) {
        return {
          country: parsed.country,
          display: formatNational(parsed.country, parsed.nationalNumber),
        };
      }
    } catch {
      // fall through to default below
    }
    return {
      country: DEFAULT_COUNTRY,
      display: formatNational(DEFAULT_COUNTRY, value.replace(/\D/g, "")),
    };
  }
  return { country: DEFAULT_COUNTRY, display: "" };
}

type Props = {
  label: string;
  value: string;
  onChange: (e164: string) => void;
  error?: string;
};

export function PhoneField({ label, value, onChange, error }: Props): JSX.Element {
  const initial = useMemo(() => parseInitial(value), [value]);
  const [country, setCountry] = useState<CountryCode>(initial.country);
  const [display, setDisplay] = useState<string>(initial.display);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useClickOutside(dropdownRef, () => setOpen(false), open);

  const active = COUNTRIES.find((c) => c.code === country) ?? COUNTRIES[0];

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || `+${c.dialCode}`.includes(q),
    );
  }, [query]);

  const handleInput = (raw: string): void => {
    const digits = raw.replace(/\D/g, "");
    setDisplay(formatNational(country, digits));
    onChange(toE164(country, digits));
  };

  const handleCountry = (next: CountryCode): void => {
    const digits = display.replace(/\D/g, "");
    setCountry(next);
    setDisplay(formatNational(next, digits));
    onChange(toE164(next, digits));
    setOpen(false);
    setQuery("");
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className={labelClass}>{label}</span>
      <div className="flex gap-2">
        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={`Country code, currently ${active.name} +${active.dialCode}`}
            className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary transition-colors hover:bg-surface-secondary"
          >
            <span aria-hidden="true">{active.flag}</span>
            <span>+{active.dialCode}</span>
            <ChevronDown className="h-4 w-4 text-text-muted" aria-hidden="true" />
          </button>

          {open ? (
            <div className="absolute left-0 top-full z-20 mt-1 w-72 overflow-hidden rounded-md border border-border bg-surface shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)]">
              <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                <Search className="h-4 w-4 text-text-muted" aria-hidden="true" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search country or code…"
                  aria-label="Search country"
                  className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
                />
              </div>
              <ul className="max-h-60 overflow-y-auto py-1">
                {filteredCountries.map((c) => (
                  <li key={c.code}>
                    <button
                      type="button"
                      onClick={() => handleCountry(c.code)}
                      className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-surface-secondary ${
                        c.code === country
                          ? "font-medium text-accent"
                          : "text-text-primary"
                      }`}
                    >
                      <span aria-hidden="true">{c.flag}</span>
                      <span className="flex-1 truncate">{c.name}</span>
                      <span className="text-text-muted">+{c.dialCode}</span>
                    </button>
                  </li>
                ))}
                {filteredCountries.length === 0 ? (
                  <li className="px-3 py-2 text-sm text-text-muted">
                    No matches
                  </li>
                ) : null}
              </ul>
            </div>
          ) : null}
        </div>

        <input
          type="tel"
          inputMode="tel"
          value={display}
          onChange={(event) => handleInput(event.target.value)}
          placeholder="(555) 000-0000"
          aria-label={label}
          className={`${inputClass} flex-1`}
        />
      </div>
      {error ? (
        <span role="alert" className="text-xs text-error">
          {error}
        </span>
      ) : null}
    </div>
  );
}
