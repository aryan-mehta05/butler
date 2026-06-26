// The "strong match" threshold — a job at or above this score is counted as a
// strong match (the High/Low filter and the search success banner). Defined
// once here; never hardcode 70 elsewhere.
export const MATCH_THRESHOLD = 70;

// Token background class for a match-score bar fill, tiered to mirror the
// Find Jobs mockup: 90+ green, 80–89 blue, below 80 orange. These are the
// canonical match-score colors (ui-tokens.md → Match Score Colors).
export function matchScoreColor(score: number): string {
  if (score >= 90) return "bg-success";
  if (score >= 80) return "bg-info";
  return "bg-warning";
}
