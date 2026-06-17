import type { JSX } from "react";
import { CircleAlert } from "lucide-react";

type Props = {
  percent: number;
  missing: string[];
};

const RADIUS = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type Tier = {
  // Whole literal class strings so Tailwind v4 generates each utility.
  card: string;
  ring: string;
  accent: string;
  tag: string;
};

// Color tiers by completion: dark-red < 40 < red < 60 < amber < 80 < light-green
// < 90 < green. The card is tinted with the tier color at low opacity so the
// content stays readable.
function tierFor(percent: number): Tier {
  if (percent < 40)
    return {
      card: "border-error-dark/30 bg-error-dark/10",
      ring: "stroke-error-dark",
      accent: "text-error-dark",
      tag: "bg-error-dark/10 text-error-dark",
    };
  if (percent < 60)
    return {
      card: "border-error/30 bg-error/10",
      ring: "stroke-error",
      accent: "text-error",
      tag: "bg-error/10 text-error",
    };
  if (percent < 80)
    return {
      card: "border-warning/30 bg-warning/10",
      ring: "stroke-warning",
      accent: "text-warning",
      tag: "bg-warning/10 text-warning",
    };
  if (percent < 90)
    return {
      card: "border-success-alt/30 bg-success-alt/10",
      ring: "stroke-success-alt",
      accent: "text-success-alt",
      tag: "bg-success-alt/10 text-success-alt",
    };
  return {
    card: "border-success/30 bg-success/10",
    ring: "stroke-success",
    accent: "text-success",
    tag: "bg-success/10 text-success",
  };
}

export function CompletionIndicator({ percent, missing }: Props): JSX.Element {
  const offset = CIRCUMFERENCE - (percent / 100) * CIRCUMFERENCE;
  const tier = tierFor(percent);

  return (
    <section
      className={`flex items-center justify-between gap-6 rounded-2xl border p-6 shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)] ${tier.card}`}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <CircleAlert className={`h-5 w-5 ${tier.accent}`} aria-hidden="true" />
          <h2 className="text-base font-semibold text-text-primary">
            Profile needs attention
          </h2>
        </div>
        <p className="max-w-md text-sm text-text-secondary">
          Add the {missing.length} field{missing.length === 1 ? "" : "s"} below
          to reach 100% — a complete profile improves match quality and resume
          generation.
        </p>
        <div className="flex flex-wrap gap-2">
          {missing.map((field) => (
            <span
              key={field}
              className={`rounded-full px-3 py-1 text-xs font-medium uppercase tracking-wide ${tier.tag}`}
            >
              {field}
            </span>
          ))}
        </div>
      </div>

      <div
        className="relative h-24 w-24 shrink-0"
        role="img"
        aria-label={`Profile ${percent}% complete`}
      >
        <svg className="h-full w-full -rotate-90" viewBox="0 0 80 80">
          <circle
            cx="40"
            cy="40"
            r={RADIUS}
            fill="none"
            strokeWidth="6"
            className="stroke-border-light"
          />
          <circle
            cx="40"
            cy="40"
            r={RADIUS}
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
            className={`transition-[stroke-dashoffset] duration-500 ${tier.ring}`}
          />
        </svg>
        <span
          className={`absolute inset-0 flex items-center justify-center text-lg font-semibold ${tier.accent}`}
        >
          {percent}%
        </span>
      </div>
    </section>
  );
}
