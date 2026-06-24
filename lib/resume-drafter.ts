import "server-only";

import { degreeLabel, formatDateRange } from "@/lib/format-dates";
import { GPT_MODEL, openai } from "@/lib/openai";
import { serializeProfileForPrompt } from "@/lib/serialize-profile";
import type {
  GptDraftOutput,
  ProfileFormState,
  ResumeContent,
  ResumeEducationEntry,
  ResumeEntry,
  ResumeProjectEntry,
  ResumeSkillCategory,
  ResumeSkillSuggestion,
} from "@/types";

// Server-only resume drafter: the whole profile (via the shared serializer) →
// GPT-4o phrasing (summary, skill categories + advice, polished/rewritten
// bullets keyed by entry id) → a deterministic merge that fills in everything
// GPT must NOT touch (name, contacts, dates, locations, links). The result is
// the editable ResumeContent the user reviews before the PDF is rendered.

export type DraftResult = {
  data: ResumeContent | null;
  error: string | null;
};

// Generation caps — keep the model call bounded and a single entry readable.
const MAX_BULLETS_PER_ENTRY = 6;
const MAX_BULLET_LENGTH = 400;
const MAX_SKILL_CATEGORIES = 8;
const MAX_SKILL_SUGGESTIONS = 6;
const MAX_SUMMARY_LENGTH = 800;

function str(value: unknown, max = MAX_BULLET_LENGTH): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (trimmed.length === 0) return undefined;
  return trimmed.length > max ? trimmed.slice(0, max) : trimmed;
}

// Clean a list of strings: trim, drop empties, de-dupe (case-insensitive), cap.
function strList(value: unknown, cap: number): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const s = str(item);
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= cap) break;
  }
  return out;
}

// Split a stored multi-line bullet blob into clean lines (strip "- " prefixes).
function splitBullets(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, MAX_BULLETS_PER_ENTRY);
}

function buildPrompt(serialized: string, rewrite: boolean): string {
  const bulletMode = rewrite
    ? `REWRITE every bullet for maximum impact: lead with a strong past-tense action verb, surface scope and results, and make each line resume-grade. You may rephrase aggressively, but you must NEVER invent facts, metrics, numbers, technologies, or outcomes that are not in the source. Keep any existing numbers exactly.`
    : `LIGHTLY POLISH every bullet: fix grammar, tighten wording, lead with a strong action verb, and keep a consistent professional voice. Do NOT add, remove, reorder facts, or invent any metric/number/technology — preserve all information from the source.`;

  return `You are an expert technical resume writer. Using ONLY the candidate profile below, produce JSON for a polished one-page resume. Return ONLY a JSON object with exactly these keys:

{
  "summary": string,                  // a TIGHT professional summary: at most 2 short sentences, ~30 words total (fits 2 lines on the resume), third person without pronouns, grounded ONLY in the profile (title, years, top skills, domains). Never invent employers, numbers, or claims.
  "skills": [                         // group the candidate's skills into 4-6 logical, named categories (e.g. "Programming", "AI/LLM Engineering", "MLOps", "Backend/Data", "Cloud/DevOps", "Frontend"). Use ONLY skills that appear in the profile's SKILLS list. Place EVERY profile skill into exactly one category — do not drop any here (use the suggestions field to advise removals instead).
    { "label": string, "items": string[] }
  ],
  "skillSuggestions": [               // optional advice, up to ${MAX_SKILL_SUGGESTIONS} total. "remove": a profile skill that is weak, generic, or redundant for this candidate's target roles. "add": a skill NOT in the profile that their experience clearly supports and that would strengthen the resume. Always give a short reason. These are advisory only.
    { "type": "remove" | "add", "skill": string, "reason": string }
  ],
  "experience": [                     // one object per WORK EXPERIENCE entry, matched by its [id:...]
    { "id": string, "bullets": string[] }   // ${MAX_BULLETS_PER_ENTRY} bullets max, plain text (no leading dash). ${bulletMode}
  ],
  "projects": [                       // one object per PROJECTS entry, matched by its [id:...]
    { "id": string, "bullets": string[] }
  ],
  "leadership": [                     // one object per LEADERSHIP entry, matched by its [id:...]
    { "id": string, "bullets": string[] }
  ],
  "education": [                      // one object per EDUCATION entry, matched by its [id:...]
    { "id": string, "coursework": string[] }  // relevant coursework / honors as short items, or [] if none in the profile
  ]
}

Rules:
- Use the EXACT [id:...] values from the profile to key experience, projects, leadership, and education. Do not invent ids.
- ${bulletMode}
- Do not output names, dates, locations, company names, or links — only the phrasing fields above. Those are handled separately.
- Return valid JSON only.

CANDIDATE PROFILE:
${serialized}`;
}

function coerceDraft(raw: Record<string, unknown>): GptDraftOutput {
  const out: GptDraftOutput = {};

  out.summary = str(raw.summary, MAX_SUMMARY_LENGTH);

  if (Array.isArray(raw.skills)) {
    out.skills = raw.skills
      .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === "object")
      .slice(0, MAX_SKILL_CATEGORIES)
      .map((c) => ({ label: str(c.label, 80), items: strList(c.items, 40) }));
  }

  if (Array.isArray(raw.skillSuggestions)) {
    out.skillSuggestions = raw.skillSuggestions
      .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === "object")
      .slice(0, MAX_SKILL_SUGGESTIONS)
      .map((s) => ({ type: str(s.type, 16), skill: str(s.skill, 80), reason: str(s.reason, 240) }));
  }

  const idBullets = (value: unknown): { id?: string; bullets?: string[] }[] => {
    if (!Array.isArray(value)) return [];
    return value
      .filter((e): e is Record<string, unknown> => Boolean(e) && typeof e === "object")
      .map((e) => ({ id: str(e.id, 80), bullets: strList(e.bullets, MAX_BULLETS_PER_ENTRY) }));
  };

  out.experience = idBullets(raw.experience);
  out.projects = idBullets(raw.projects);
  out.leadership = idBullets(raw.leadership);

  if (Array.isArray(raw.education)) {
    out.education = raw.education
      .filter((e): e is Record<string, unknown> => Boolean(e) && typeof e === "object")
      .map((e) => ({ id: str(e.id, 80), coursework: strList(e.coursework, 20) }));
  }

  return out;
}

// Deterministic merge: profile facts + GPT phrasing → editable ResumeContent.
// GPT bullets are matched to entries by id; when missing, fall back to the
// profile's own stored lines so no entry is ever left empty.
function buildResumeContent(
  profile: ProfileFormState,
  gpt: GptDraftOutput,
): ResumeContent {
  const contacts = [
    profile.email,
    profile.phone,
    profile.portfolioUrl,
    profile.linkedinUrl,
  ]
    .map((c) => c.trim())
    .filter(Boolean);

  const skills = buildSkills(profile, gpt);
  const skillSuggestions = buildSuggestions(profile, gpt);

  const bulletsById = (
    entries: { id?: string; bullets?: string[] }[] | undefined,
  ): Map<string, string[]> => {
    const map = new Map<string, string[]>();
    for (const e of entries ?? []) {
      if (e.id && e.bullets && e.bullets.length > 0) map.set(e.id, e.bullets);
    }
    return map;
  };

  const expBullets = bulletsById(gpt.experience);
  const projBullets = bulletsById(gpt.projects);
  const leadBullets = bulletsById(gpt.leadership);
  const eduCoursework = new Map<string, string[]>();
  for (const e of gpt.education ?? []) {
    if (e.id && e.coursework && e.coursework.length > 0) {
      eduCoursework.set(e.id, e.coursework);
    }
  }

  const experience: ResumeEntry[] = profile.workExperience.map((r) => ({
    id: r.id,
    include: true,
    org: r.company,
    title: r.title,
    location: r.location ?? "",
    dateRange: formatDateRange(r),
    bullets: expBullets.get(r.id) ?? splitBullets(r.responsibilities),
  }));

  const leadership: ResumeEntry[] = profile.leadership.map((l) => ({
    id: l.id,
    include: true,
    org: l.organization,
    title: l.role,
    location: l.location ?? "",
    dateRange: formatDateRange(l),
    bullets: leadBullets.get(l.id) ?? splitBullets(l.responsibilities),
  }));

  const projects: ResumeProjectEntry[] = profile.projects.map((p) => ({
    id: p.id,
    include: true,
    name: p.name,
    link: p.link,
    technologies: p.technologies,
    bullets: projBullets.get(p.id) ?? splitBullets(p.bullets),
  }));

  const education: ResumeEducationEntry[] = profile.education.map((e) => ({
    id: e.id,
    include: true,
    institution: e.institution,
    degreeField: [degreeLabel(e.degree), e.field].filter(Boolean).join(", "),
    location: e.location ?? "",
    dateRange: e.graduationYear,
    coursework: eduCoursework.get(e.id) ?? splitBullets(e.highlights),
  }));

  return {
    header: { fullName: profile.fullName, contacts },
    summary: gpt.summary ?? "",
    skills,
    skillSuggestions,
    experience,
    projects,
    leadership,
    education,
  };
}

// Categorize skills from GPT, but never silently drop a profile skill: items
// are filtered to the profile's flat skills (case-insensitive, canonical
// casing preserved), and any leftover skill lands in an "Additional" category.
function buildSkills(
  profile: ProfileFormState,
  gpt: GptDraftOutput,
): ResumeSkillCategory[] {
  const canonical = new Map<string, string>();
  for (const skill of profile.skills) canonical.set(skill.toLowerCase(), skill);

  const used = new Set<string>();
  const categories: ResumeSkillCategory[] = [];

  for (const cat of gpt.skills ?? []) {
    if (!cat.label) continue;
    const items: string[] = [];
    for (const item of cat.items ?? []) {
      const real = canonical.get(item.toLowerCase());
      if (real && !used.has(real)) {
        used.add(real);
        items.push(real);
      }
    }
    if (items.length > 0) categories.push({ label: cat.label, items });
  }

  const leftover = profile.skills.filter((s) => !used.has(s));
  if (leftover.length > 0) {
    if (categories.length === 0) {
      categories.push({ label: "Skills", items: leftover });
    } else {
      categories.push({ label: "Additional", items: leftover });
    }
  }

  return categories;
}

// Keep "remove" suggestions only when they name a real profile skill (mapped to
// its canonical casing); "add" suggestions are free-form (intentionally outside
// the profile — they are opt-in proposals the user can accept in the modal).
function buildSuggestions(
  profile: ProfileFormState,
  gpt: GptDraftOutput,
): ResumeSkillSuggestion[] {
  const canonical = new Map<string, string>();
  for (const skill of profile.skills) canonical.set(skill.toLowerCase(), skill);

  const out: ResumeSkillSuggestion[] = [];
  for (const s of gpt.skillSuggestions ?? []) {
    if (!s.skill || !s.reason) continue;
    if (s.type === "remove") {
      const real = canonical.get(s.skill.toLowerCase());
      if (real) out.push({ type: "remove", skill: real, reason: s.reason });
    } else if (s.type === "add") {
      // Don't propose adding something the candidate already lists.
      if (!canonical.has(s.skill.toLowerCase())) {
        out.push({ type: "add", skill: s.skill, reason: s.reason });
      }
    }
  }
  return out;
}

export async function draftResume(
  profile: ProfileFormState,
  opts: { rewrite: boolean },
): Promise<DraftResult> {
  const serialized = serializeProfileForPrompt(profile);

  try {
    const response = await openai.chat.completions.create({
      model: GPT_MODEL,
      response_format: { type: "json_object" },
      // 0.7 for resume generation — natural variation (library-docs).
      temperature: 0.7,
      // Generous ceiling: rewriting bullets across every section + categorized
      // skills + suggestions can be large; too small a cap truncates the JSON.
      max_tokens: 3000,
      messages: [
        {
          role: "system",
          content:
            "You write polished, ATS-friendly technical resumes. Return only valid JSON. Never invent facts, metrics, employers, or technologies that are not in the candidate profile.",
        },
        { role: "user", content: buildPrompt(serialized, opts.rewrite) },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return { data: null, error: "Could not draft your resume. Please try again." };
    }

    const parsed = JSON.parse(content) as Record<string, unknown>;
    return { data: buildResumeContent(profile, coerceDraft(parsed)), error: null };
  } catch (err: unknown) {
    console.error("[lib/resume-drafter/model]", err);
    return { data: null, error: "Could not draft your resume. Please try again." };
  }
}
