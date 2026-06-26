import "server-only";

import { GPT_MODEL, openai } from "@/lib/openai";
import { serializeProfileForPrompt } from "@/lib/serialize-profile";
import type { ProfileFormState } from "@/types";

// ── Job matcher (feature 10 / 10b) ───────────────────────────────────────────
// Scores jobs against the candidate's WHOLE profile in a SINGLE GPT-4o call (the
// profile — serialized once via the shared serializer — is large, so batching
// avoids sending it once per job). The model returns one entry per job, keyed by
// index; we coerce defensively (mirrors lib/resume-drafter.ts) so a malformed
// item can never crash the route, and key results back by index.
//
// Decoupled from Adzuna's shape: takes a flat ScorableJob so it can score any
// source (search results now, url-imported jobs later).
//
// GUARDRAIL (memory agents-read-profile-broadly): the prompt always serializes
// the entire profile via serializeProfileForPrompt — never cherry-picked columns.

// The minimal job shape the matcher needs (DiscoveredJob.aboutRole → description).
export type ScorableJob = {
  title: string;
  company: string;
  location: string;
  description: string;
};

export type ScoredJob = {
  matchScore: number; // 0-100
  matchReason: string;
  matchedSkills: string[];
  missingSkills: string[];
};

const MAX_REASON_LENGTH = 600;
const MAX_SKILL_LENGTH = 80;
const MAX_SKILLS = 12;

function clampScore(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function str(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return trimmed.length > max ? trimmed.slice(0, max) : trimmed;
}

function strList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const s = str(item, MAX_SKILL_LENGTH);
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= MAX_SKILLS) break;
  }
  return out;
}

const EMPTY_SCORE: ScoredJob = {
  matchScore: 0,
  matchReason: "Could not score this role against your profile.",
  matchedSkills: [],
  missingSkills: [],
};

function buildPrompt(serialized: string, jobs: ScorableJob[]): string {
  const jobsBlock = jobs
    .map((j, i) =>
      [
        `[index:${i}]`,
        `Title: ${j.title}`,
        `Company: ${j.company || "Unknown"}`,
        `Location: ${j.location || "Unknown"}`,
        `Description: ${(j.description ?? "").replace(/\s+/g, " ").trim()}`,
      ].join("\n"),
    )
    .join("\n\n");

  return `You are a precise technical job-matching assistant. Score each job below against the candidate profile. Use ONLY the information given — never invent skills the candidate doesn't list or requirements not implied by the job.

Return ONLY a JSON object with exactly this shape:
{
  "results": [
    {
      "index": number,            // the [index:N] of the job
      "matchScore": number,       // integer 0-100, how well this candidate fits THIS role
      "matchReason": string,      // ONE tight paragraph: why this score, grounded in the profile + posting
      "matchedSkills": string[],  // skills the candidate HAS that this role wants
      "missingSkills": string[]   // skills this role wants that the candidate lacks
    }
  ]
}

Rules:
- Return one result object per job, each keyed by its exact [index:N] value. Do not skip any job.
- matchScore reflects genuine fit (skills, seniority, domain) — be discerning, not generous.
- Keep matchReason to one or two sentences. Skills lists are short (the most relevant only).
- Return valid JSON only.

CANDIDATE PROFILE:
${serialized}

JOBS TO SCORE:
${jobsBlock}`;
}

// Score all jobs in one call. Returns a ScoredJob[] aligned 1:1 with `jobs`
// (same order); any job the model omits or returns malformed gets EMPTY_SCORE.
// Throws on an outright model/parse failure so the route marks the run failed.
export async function scoreJobs(
  jobs: ScorableJob[],
  profile: ProfileFormState,
): Promise<ScoredJob[]> {
  if (jobs.length === 0) return [];

  const serialized = serializeProfileForPrompt(profile);

  const response = await openai.chat.completions.create({
    model: GPT_MODEL,
    response_format: { type: "json_object" },
    // 0.3 for scoring — deterministic (library-docs).
    temperature: 0.3,
    max_tokens: 1500,
    messages: [
      {
        role: "system",
        content:
          "You score job postings against a candidate profile. Return only valid JSON. Never invent skills or requirements not present in the inputs.",
      },
      { role: "user", content: buildPrompt(serialized, jobs) },
    ],
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("Empty scoring response from model");
  }

  const parsed = JSON.parse(content) as { results?: unknown };
  const results = Array.isArray(parsed.results) ? parsed.results : [];

  // Key the model's results back to job indices; default any gap to EMPTY_SCORE.
  const byIndex = new Map<number, ScoredJob>();
  for (const item of results) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const idx = Number(r.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= jobs.length) continue;
    byIndex.set(idx, {
      matchScore: clampScore(r.matchScore),
      matchReason: str(r.matchReason, MAX_REASON_LENGTH) || EMPTY_SCORE.matchReason,
      matchedSkills: strList(r.matchedSkills),
      missingSkills: strList(r.missingSkills),
    });
  }

  return jobs.map((_, i) => byIndex.get(i) ?? EMPTY_SCORE);
}
