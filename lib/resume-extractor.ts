import "server-only";

import { PDFParse } from "pdf-parse";
import { GPT_MODEL, openai } from "@/lib/openai";
import {
  DEGREE_OPTIONS,
  EXPERIENCE_OPTIONS,
  INDUSTRIES,
  REMOTE_OPTIONS,
  WORK_AUTHORIZATION_OPTIONS,
} from "@/lib/options";
import type {
  ExtractedEducation,
  ExtractedLeadership,
  ExtractedProfile,
  ExtractedProject,
  ExtractedRole,
} from "@/types";

// Server-only resume extraction: PDF bytes → raw text (pdf-parse v2) → GPT-4o
// structured into the editable ProfileFormState fields. The route is a thin
// HTTP boundary; this module owns the parse + model call + validation so the
// extracted shape is always trusted before it reaches the client.

export type ExtractResult = {
  data: ExtractedProfile | null;
  error: string | null;
};

// PDFs shorter than this almost certainly failed to yield real text (e.g. an
// image-only scan) — surface the friendly error rather than calling the model.
const MIN_TEXT_LENGTH = 40;
// Cap the text we send to GPT-4o so a long resume can't blow up cost/latency.
const MAX_TEXT_LENGTH = 15_000;
const MAX_ROLES = 3;
const MAX_EDUCATION = 3;
const MAX_PROJECTS = 4;
const MAX_LEADERSHIP = 3;

const EXPERIENCE_VALUES = new Set(EXPERIENCE_OPTIONS.map((o) => o.value));
const REMOTE_VALUES = new Set(REMOTE_OPTIONS.map((o) => o.value));
const DEGREE_VALUES = new Set(DEGREE_OPTIONS.map((o) => o.value));
const WORK_AUTH_VALUES = new Set(WORK_AUTHORIZATION_OPTIONS.map((o) => o.value));
const INDUSTRY_VALUES = new Set(INDUSTRIES);

function buildPrompt(text: string): string {
  return `Extract structured profile data from the resume text below. Return ONLY a JSON object with these optional keys — OMIT any key you cannot determine from the text (do not guess or invent values, do not return empty strings):

{
  "fullName": string,
  "phone": string,                  // E.164 if possible, e.g. "+14155551234"
  "location": string,               // "City, Country"
  "linkedinUrl": string,
  "portfolioUrl": string,           // personal site or GitHub URL
  "workAuthorization": one of [${WORK_AUTHORIZATION_OPTIONS.map((o) => o.value).join(", ")}],
  "currentTitle": string,           // most recent job title
  "experienceLevel": one of [${EXPERIENCE_OPTIONS.map((o) => o.value).join(", ")}],
  "yearsExperience": string,        // total years as a number string, e.g. "5"
  "skills": string[],             // EVERY skill listed anywhere in the resume (skills section, tools, technologies). Do NOT truncate or cap — include all of them.
  "industries": string[],           // ONLY values from this list, else omit: [${INDUSTRIES.join(", ")}]
  "workExperience": [               // up to ${MAX_ROLES} most recent roles
    {
      "company": string,
      "title": string,
      "location": string,           // "City, State/Country" if shown, else ""
      "startDate": string,          // "YYYY-MM" if known
      "endDate": string,            // "YYYY-MM", or "" if current
      "current": boolean,
      "responsibilities": string    // EVERY bullet point / responsibility for this role, each on its OWN line (newline-separated), prefixed with "- ". Preserve every bullet VERBATIM — do NOT summarize, condense, merge, reword, or drop any. Keep all of them.
    }
  ],
  "education": [                    // up to ${MAX_EDUCATION} entries, most recent first — ALL degrees, never just one
    {
      "degree": one of [${DEGREE_OPTIONS.map((o) => o.value).join(", ")}],
      "field": string,
      "institution": string,
      "location": string,           // "City, State/Country" if shown, else ""
      "graduationYear": string,     // "YYYY"
      "highlights": string          // optional: GPA, honors, relevant coursework, thesis — each on its own line ("- " prefixed). Preserve verbatim; omit if none.
    }
  ],
  "projects": [                     // up to ${MAX_PROJECTS} projects
    {
      "name": string,
      "technologies": string,       // comma-separated tech/tools used, e.g. "Next.js, TypeScript"
      "link": string,               // repo/demo URL if present, else ""
      "bullets": string             // EVERY bullet describing the project, each on its OWN line ("- " prefixed). Preserve VERBATIM — do NOT summarize, merge, or drop any.
    }
  ],
  "leadership": [                   // up to ${MAX_LEADERSHIP} leadership / volunteering entries
    {
      "organization": string,
      "role": string,
      "location": string,           // "City, State/Country" if shown, else ""
      "startDate": string,          // "YYYY-MM" if known
      "endDate": string,            // "YYYY-MM", or "" if current
      "current": boolean,
      "responsibilities": string    // EVERY bullet, each on its OWN line ("- " prefixed). Preserve VERBATIM — do NOT summarize, merge, or drop any.
    }
  ],
  "jobTitlesSeeking": string,       // comma-separated
  "remotePreference": one of [${REMOTE_OPTIONS.map((o) => o.value).join(", ")}],
  "salaryExpectation": string,
  "preferredLocations": string      // comma-separated
}

RESUME TEXT:
${text}`;
}

function str(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function enumValue(value: unknown, allowed: Set<string>): string | undefined {
  const s = str(value);
  return s && allowed.has(s) ? s : undefined;
}

// `cap` is optional — omit it to keep every value (e.g. skills, which must not
// be truncated). De-dupes while preserving order.
function strArray(value: unknown, cap?: number): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const s = str(item);
    if (s && !seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
    if (cap !== undefined && out.length >= cap) break;
  }
  return out.length > 0 ? out : undefined;
}

function roleArray(value: unknown): ExtractedRole[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out: ExtractedRole[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const company = str(r.company) ?? "";
    const title = str(r.title) ?? "";
    // A role with neither a company nor a title carries no signal — skip it.
    if (!company && !title) continue;
    out.push({
      company,
      title,
      location: str(r.location) ?? "",
      startDate: str(r.startDate) ?? "",
      endDate: str(r.endDate) ?? "",
      current: r.current === true,
      responsibilities: str(r.responsibilities) ?? "",
    });
    if (out.length >= MAX_ROLES) break;
  }
  return out.length > 0 ? out : undefined;
}

function leadershipArray(value: unknown): ExtractedLeadership[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out: ExtractedLeadership[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const organization = str(r.organization) ?? "";
    const role = str(r.role) ?? "";
    // Needs at least an org or a role to be meaningful.
    if (!organization && !role) continue;
    out.push({
      organization,
      role,
      location: str(r.location) ?? "",
      startDate: str(r.startDate) ?? "",
      endDate: str(r.endDate) ?? "",
      current: r.current === true,
      responsibilities: str(r.responsibilities) ?? "",
    });
    if (out.length >= MAX_LEADERSHIP) break;
  }
  return out.length > 0 ? out : undefined;
}

function projectArray(value: unknown): ExtractedProject[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out: ExtractedProject[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const name = str(r.name);
    if (!name) continue; // a project with no name carries no signal
    out.push({
      name,
      technologies: str(r.technologies) ?? "",
      link: str(r.link) ?? "",
      bullets: str(r.bullets) ?? "",
    });
    if (out.length >= MAX_PROJECTS) break;
  }
  return out.length > 0 ? out : undefined;
}

function educationArray(value: unknown): ExtractedEducation[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out: ExtractedEducation[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const e = raw as Record<string, unknown>;
    const degree = enumValue(e.degree, DEGREE_VALUES);
    const field = str(e.field);
    const institution = str(e.institution);
    const location = str(e.location);
    const graduationYear = str(e.graduationYear);
    const highlights = str(e.highlights);
    if (!degree && !field && !institution && !graduationYear && !highlights) {
      continue;
    }
    out.push({
      degree: degree ?? "",
      field: field ?? "",
      institution: institution ?? "",
      location: location ?? "",
      graduationYear: graduationYear ?? "",
      highlights: highlights ?? "",
    });
    if (out.length >= MAX_EDUCATION) break;
  }
  return out.length > 0 ? out : undefined;
}

// Coerce the model's JSON into a trusted ExtractedProfile: drop invalid enum
// values, unknown industries, and empty fields so the client only ever sees
// values that are safe to merge into the form.
function coerce(raw: Record<string, unknown>): ExtractedProfile {
  const profile: ExtractedProfile = {};

  const assign = <K extends keyof ExtractedProfile>(
    key: K,
    value: ExtractedProfile[K] | undefined,
  ): void => {
    if (value !== undefined) profile[key] = value;
  };

  assign("fullName", str(raw.fullName));
  assign("phone", str(raw.phone));
  assign("location", str(raw.location));
  assign("linkedinUrl", str(raw.linkedinUrl));
  assign("portfolioUrl", str(raw.portfolioUrl));
  assign("workAuthorization", enumValue(raw.workAuthorization, WORK_AUTH_VALUES));
  assign("currentTitle", str(raw.currentTitle));
  assign("experienceLevel", enumValue(raw.experienceLevel, EXPERIENCE_VALUES));
  assign("yearsExperience", str(raw.yearsExperience));
  assign("skills", strArray(raw.skills));
  assign(
    "industries",
    strArray(raw.industries, INDUSTRIES.length)?.filter((i) =>
      INDUSTRY_VALUES.has(i),
    ),
  );
  assign("workExperience", roleArray(raw.workExperience));
  assign("education", educationArray(raw.education));
  assign("projects", projectArray(raw.projects));
  assign("leadership", leadershipArray(raw.leadership));
  assign("jobTitlesSeeking", str(raw.jobTitlesSeeking));
  assign("remotePreference", enumValue(raw.remotePreference, REMOTE_VALUES));
  assign("salaryExpectation", str(raw.salaryExpectation));
  assign("preferredLocations", str(raw.preferredLocations));

  // industries may have been assigned an empty array after the filter — drop it.
  if (profile.industries && profile.industries.length === 0) {
    delete profile.industries;
  }

  return profile;
}

async function extractText(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    return result.text ?? "";
  } finally {
    await parser.destroy();
  }
}

export async function extractProfileFromPdf(
  buffer: Buffer,
): Promise<ExtractResult> {
  let text: string;
  try {
    text = await extractText(buffer);
  } catch (err: unknown) {
    console.error("[lib/resume-extractor/parse]", err);
    return {
      data: null,
      error: "Could not read this PDF. Please try a different file.",
    };
  }

  if (text.trim().length < MIN_TEXT_LENGTH) {
    return {
      data: null,
      error:
        "Could not extract text from this PDF. Please try a different file.",
    };
  }

  const clipped = text.slice(0, MAX_TEXT_LENGTH);

  try {
    const response = await openai.chat.completions.create({
      model: GPT_MODEL,
      response_format: { type: "json_object" },
      temperature: 0.3,
      // Generous ceiling: preserving every bullet across work/projects/leadership
      // + all skills + multiple education entries can be large; too small a cap
      // truncates the JSON and breaks the parse.
      max_tokens: 4000,
      messages: [
        {
          role: "system",
          content:
            "You extract structured profile data from resumes. Return only valid JSON. Never invent details that are not in the resume. For work experience, preserve EVERY responsibility/bullet point verbatim as separate newline-separated lines — never summarize, condense, or merge them into one.",
        },
        { role: "user", content: buildPrompt(clipped) },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return { data: null, error: "Could not read this resume. Please try again." };
    }

    const parsed = JSON.parse(content) as Record<string, unknown>;
    return { data: coerce(parsed), error: null };
  } catch (err: unknown) {
    console.error("[lib/resume-extractor/model]", err);
    return { data: null, error: "Could not read this resume. Please try again." };
  }
}
