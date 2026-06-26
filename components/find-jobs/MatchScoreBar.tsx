import type { JSX } from "react";
import { matchScoreColor } from "@/lib/utils";

type Props = {
  score: number;
};

// Inline match-score indicator: a fixed-width track with a tier-colored fill
// next to the dark percentage. The fill width is data-driven, so it is the one
// place a computed `style` is used (a percentage can't be a token class).
export function MatchScoreBar({ score }: Props): JSX.Element {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="h-1 w-16 overflow-hidden rounded-full bg-border-light">
        <span
          className={`block h-full rounded-full ${matchScoreColor(score)}`}
          style={{ width: `${score}%` }}
        />
      </span>
      <span className="text-sm font-medium text-text-primary">{score}%</span>
    </span>
  );
}
