import { DEGREE_OPTIONS } from "@/lib/options";

// Pure date/label formatting shared by the profile form cards (client), the
// prompt serializer, and the resume content-builder (server). No side effects
// or client/server-only imports, so every layer formats dates identically.

const MONTH_ABBR = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const MONTH_NAMES = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

// Normalize a stored month value to "Mon YYYY". Handles both stored shapes:
//   "January 2022"  (MonthYearPicker)  → "Jan 2022"
//   "2022-01"       (resume extractor) → "Jan 2022"
// Anything else passes through unchanged.
export function formatMonthYear(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const iso = trimmed.match(/^(\d{4})-(\d{2})$/);
  if (iso) {
    const month = Number(iso[2]);
    if (month >= 1 && month <= 12) return `${MONTH_ABBR[month - 1]} ${iso[1]}`;
    return iso[1];
  }

  const named = trimmed.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (named) {
    const index = MONTH_NAMES.indexOf(named[1].toLowerCase());
    if (index !== -1) return `${MONTH_ABBR[index]} ${named[2]}`;
  }

  return trimmed;
}

export function formatDateRange(item: {
  startDate: string;
  endDate: string;
  current: boolean;
}): string {
  const start = item.startDate ? formatMonthYear(item.startDate) : "";
  const end = item.current
    ? "Present"
    : item.endDate
      ? formatMonthYear(item.endDate)
      : "";
  if (start && end) return `${start} – ${end}`;
  return start || end || "";
}

export function degreeLabel(value: string): string {
  return DEGREE_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

// Human "time ago" label for the Find Jobs DATE FOUND column (feature 10). Takes
// an ISO timestamp (jobs.found_at) and returns "Just now" / "2 hours ago" /
// "Yesterday" / "3 days ago" / a date for older entries. Falls back to the raw
// string if it can't be parsed.
export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return iso;

  const diffMs = Date.now() - then;
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;

  return new Date(then).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
