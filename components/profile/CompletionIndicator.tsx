import type { JSX } from "react";
import { CircleAlert } from "lucide-react";
import { Card } from "@/components/ui/Card";

type Props = {
  percent: number;
  missing: string[];
};

const RADIUS = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function CompletionIndicator({ percent, missing }: Props): JSX.Element {
  const offset = CIRCUMFERENCE - (percent / 100) * CIRCUMFERENCE;

  return (
    <Card className="flex items-center justify-between gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <CircleAlert className="h-5 w-5 text-error" aria-hidden="true" />
          <h2 className="text-base font-semibold text-text-primary">
            Profile needs attention
          </h2>
        </div>
        <p className="max-w-md text-sm text-text-secondary">
          Complete the following fields to improve your chance of getting
          tailored matches and generating quality resumes.
        </p>
        {missing.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {missing.map((field) => (
              <span
                key={field}
                className="rounded-full bg-error/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-error"
              >
                {field}
              </span>
            ))}
          </div>
        ) : null}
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
            className="stroke-error transition-[stroke-dashoffset] duration-500"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-lg font-semibold text-text-primary">
          {percent}%
        </span>
      </div>
    </Card>
  );
}
