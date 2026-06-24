import "server-only";

import { degreeLabel, formatDateRange } from "@/lib/format-dates";
import {
  EXPERIENCE_OPTIONS,
  REMOTE_OPTIONS,
  WORK_AUTHORIZATION_OPTIONS,
} from "@/lib/options";
import type {
  Education,
  Leadership,
  Project,
  ProfileFormState,
  SelectOption,
  WorkExperience,
} from "@/types";

// ── The whole-profile prompt serializer (GUARDRAIL) ──────────────────────────
// This is the SINGLE place that turns a profile into prompt text. Resume
// generation (08), the job matcher (10), and the company-research agent (13)
// all import this — none cherry-pick columns. Every section and field flows
// through here, so when the profile grows new fields they reach every agent
// with zero rework. Entry ids are included verbatim so a model can key its
// structured output (e.g. per-entry bullets) back to the right entry.

function label(options: SelectOption[], value: string): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

function dateRange(item: {
  startDate: string;
  endDate: string;
  current: boolean;
}): string {
  return formatDateRange(item) || "Dates not specified";
}

// Normalize a multi-line bullet blob ("- a\n- b") into clean "- "-prefixed lines.
function bulletLines(value: string): string {
  const lines = value
    .split("\n")
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
  if (lines.length === 0) return "    (no details provided)";
  return lines.map((line) => `    - ${line}`).join("\n");
}

function serializeWork(roles: WorkExperience[]): string {
  if (roles.length === 0) return "  (none provided)";
  return roles
    .map((r, i) => {
      const head = [r.title, r.company].filter(Boolean).join(" at ") || "Role";
      const place = r.location ? ` | ${r.location}` : "";
      return [
        `  ${i + 1}. [id:${r.id}] ${head}${place} (${dateRange(r)})`,
        bulletLines(r.responsibilities),
      ].join("\n");
    })
    .join("\n");
}

function serializeLeadership(items: Leadership[]): string {
  if (items.length === 0) return "  (none provided)";
  return items
    .map((l, i) => {
      const head =
        [l.role, l.organization].filter(Boolean).join(" at ") || "Entry";
      const place = l.location ? ` | ${l.location}` : "";
      return [
        `  ${i + 1}. [id:${l.id}] ${head}${place} (${dateRange(l)})`,
        bulletLines(l.responsibilities),
      ].join("\n");
    })
    .join("\n");
}

function serializeProjects(items: Project[]): string {
  if (items.length === 0) return "  (none provided)";
  return items
    .map((p, i) => {
      const tech = p.technologies ? ` | Tech: ${p.technologies}` : "";
      const link = p.link ? ` | Link: ${p.link}` : "";
      return [
        `  ${i + 1}. [id:${p.id}] ${p.name || "Project"}${tech}${link}`,
        bulletLines(p.bullets),
      ].join("\n");
    })
    .join("\n");
}

function serializeEducation(items: Education[]): string {
  if (items.length === 0) return "  (none provided)";
  return items
    .map((e, i) => {
      const degree = e.degree ? degreeLabel(e.degree) : "";
      const head =
        [degree, e.field].filter(Boolean).join(", ") || "Education";
      const place = e.location ? ` | ${e.location}` : "";
      const year = e.graduationYear ? ` (${e.graduationYear})` : "";
      const lines = [
        `  ${i + 1}. [id:${e.id}] ${head} — ${e.institution || "Institution"}${place}${year}`,
      ];
      if (e.highlights.trim()) lines.push(bulletLines(e.highlights));
      return lines.join("\n");
    })
    .join("\n");
}

export function serializeProfileForPrompt(profile: ProfileFormState): string {
  const skills =
    profile.skills.length > 0 ? profile.skills.join(", ") : "(none provided)";
  const industries =
    profile.industries.length > 0
      ? profile.industries.join(", ")
      : "(none provided)";

  return `PERSONAL INFORMATION
  Full Name: ${profile.fullName || "(not provided)"}
  Email: ${profile.email || "(not provided)"}
  Phone: ${profile.phone || "(not provided)"}
  Location: ${profile.location || "(not provided)"}
  LinkedIn: ${profile.linkedinUrl || "(not provided)"}
  Portfolio / GitHub: ${profile.portfolioUrl || "(not provided)"}
  Work Authorization: ${
    profile.workAuthorization
      ? label(WORK_AUTHORIZATION_OPTIONS, profile.workAuthorization)
      : "(not provided)"
  }

PROFESSIONAL SUMMARY INPUTS
  Current/Recent Title: ${profile.currentTitle || "(not provided)"}
  Experience Level: ${
    profile.experienceLevel
      ? label(EXPERIENCE_OPTIONS, profile.experienceLevel)
      : "(not provided)"
  }
  Years of Experience: ${profile.yearsExperience || "(not provided)"}

SKILLS (flat, uncategorized)
  ${skills}

INDUSTRIES
  ${industries}

WORK EXPERIENCE
${serializeWork(profile.workExperience)}

PROJECTS
${serializeProjects(profile.projects)}

LEADERSHIP & VOLUNTEERING
${serializeLeadership(profile.leadership)}

EDUCATION
${serializeEducation(profile.education)}

JOB PREFERENCES
  Job Titles Seeking: ${profile.jobTitlesSeeking || "(not provided)"}
  Remote Preference: ${
    profile.remotePreference
      ? label(REMOTE_OPTIONS, profile.remotePreference)
      : "(not provided)"
  }
  Salary Expectation: ${profile.salaryExpectation || "(not provided)"}
  Preferred Locations: ${profile.preferredLocations || "(not provided)"}`;
}
