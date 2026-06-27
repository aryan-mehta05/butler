export type WorkExperience = {
  id: string;
  company: string;
  title: string;
  // Optional "City, Country" — shown on the entry line in the generated resume
  // (feature 08), left blank to omit. Stored inside the work_experience jsonb.
  location?: string;
  startDate: string;
  endDate: string;
  current: boolean;
  responsibilities: string;
};

// Leadership / volunteering mirrors work experience (org + role + dates + bullets).
export type Leadership = {
  id: string;
  organization: string;
  role: string;
  location?: string;
  startDate: string;
  endDate: string;
  current: boolean;
  responsibilities: string;
};

export type Project = {
  id: string;
  name: string;
  // Comma-separated tech/skills (matching signal), e.g. "Next.js, TypeScript".
  technologies: string;
  link: string;
  // Multi-line bullet points (one per line), like work-experience responsibilities.
  bullets: string;
};

// A single education entry. `education` is now an array of these (multiple
// degrees), each with optional multi-line `highlights` (GPA, honors, coursework).
export type Education = {
  id: string;
  degree: string;
  field: string;
  institution: string;
  location?: string;
  graduationYear: string;
  highlights: string;
};

export type ProfileFormState = {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  portfolioUrl: string;
  workAuthorization: string;
  currentTitle: string;
  experienceLevel: string;
  yearsExperience: string;
  skills: string[];
  industries: string[];
  workExperience: WorkExperience[];
  education: Education[];
  projects: Project[];
  leadership: Leadership[];
  jobTitlesSeeking: string;
  remotePreference: string;
  salaryExpectation: string;
  preferredLocations: string;
};

// Entry shapes as returned by resume extraction — no client `id` yet (the form
// generates one when the entry is applied).
export type ExtractedRole = Omit<WorkExperience, "id">;
export type ExtractedLeadership = Omit<Leadership, "id">;
export type ExtractedProject = Omit<Project, "id">;
export type ExtractedEducation = Omit<Education, "id">;

// Shape GPT-4o returns from a parsed resume (feature 07). Every field is
// optional — the model only emits what it can determine, and `email` is never
// extracted (it stays locked to the authenticated user). Mirrors the editable
// fields of ProfileFormState so it can be merged in field-by-field.
export type ExtractedProfile = {
  fullName?: string;
  phone?: string;
  location?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  workAuthorization?: string;
  currentTitle?: string;
  experienceLevel?: string;
  yearsExperience?: string;
  skills?: string[];
  industries?: string[];
  workExperience?: ExtractedRole[];
  education?: ExtractedEducation[];
  projects?: ExtractedProject[];
  leadership?: ExtractedLeadership[];
  jobTitlesSeeking?: string;
  remotePreference?: string;
  salaryExpectation?: string;
  preferredLocations?: string;
};

// ── Resume generation (feature 08) ──────────────────────────────────────────
// The editable draft the GPT drafter produces, the user edits in the review
// modal, and the PDF renderer consumes. GPT owns ONLY phrasing (summary, skill
// categorization, bullets/coursework); everything else (name, contact line,
// formatted dates, locations, links) is assembled deterministically from the
// profile so the model can never alter a fact.

// One skills row: a GPT-chosen category label + the skills under it. `items`
// are drawn from the profile's flat skills (additions arrive as suggestions).
export type ResumeSkillCategory = {
  label: string;
  items: string[];
};

// GPT advice the modal surfaces: drop a weak/redundant skill, or add one that
// reinforces the resume. Opt-in only — never auto-applied (the "never invent"
// guardrail is relaxed for these suggestions, hard everywhere else).
export type ResumeSkillSuggestion = {
  type: "remove" | "add";
  skill: string;
  reason: string;
};

// Experience + leadership share this entry shape in the resume.
export type ResumeEntry = {
  id: string;
  include: boolean;
  org: string; // company / organization (bold)
  title: string; // role / job title (italic)
  location: string; // "" to omit
  dateRange: string; // "Jan 2022 – Apr 2024" / "… – Present" (code-formatted)
  bullets: string[]; // GPT-owned, editable
};

export type ResumeProjectEntry = {
  id: string;
  include: boolean;
  name: string;
  link: string;
  technologies: string;
  bullets: string[];
};

export type ResumeEducationEntry = {
  id: string;
  include: boolean;
  institution: string;
  degreeField: string; // "Master's, Computer Science" (code-assembled, italic)
  location: string;
  dateRange: string; // graduation year
  coursework: string[]; // GPT-owned, editable ("Coursework: …")
};

// The full editable resume content (draft → client → generate).
export type ResumeContent = {
  header: {
    fullName: string;
    contacts: string[]; // ordered, blanks dropped: email, phone, portfolio, linkedin
  };
  summary: string;
  skills: ResumeSkillCategory[];
  skillSuggestions: ResumeSkillSuggestion[];
  experience: ResumeEntry[];
  projects: ResumeProjectEntry[];
  leadership: ResumeEntry[];
  education: ResumeEducationEntry[];
};

// Raw shape GPT returns from the draft call (before the deterministic merge).
// GPT only emits phrasing keyed back to profile entry ids — no names/dates/links.
export type GptDraftOutput = {
  summary?: string;
  skills?: { label?: string; items?: string[] }[];
  skillSuggestions?: { type?: string; skill?: string; reason?: string }[];
  experience?: { id?: string; bullets?: string[] }[];
  projects?: { id?: string; bullets?: string[] }[];
  leadership?: { id?: string; bullets?: string[] }[];
  education?: { id?: string; coursework?: string[] }[];
};

// ── Jobs (feature 09 — Find Jobs list) ──────────────────────────────────────
// Where a job came from. DB CHECK on jobs.source is 'search' | 'url'.
export type JobSource = "search" | "url";

// A row in the Find Jobs list. A display shape for both ephemeral discovery
// results and persisted (matched) jobs (feature 10b). `id` is the Adzuna id for
// ephemeral rows (stable React key) or the DB id once persisted. `matchScore` is
// null until the job is matched against the profile (Match Score column shows
// "—"). `postedAt` is the relative DATE POSTED label (from Adzuna `created` /
// jobs.posted_at) — the only date the table shows.
//
// `foundAt` (jobs.found_at — when the user first matched a job) is RETAINED in
// the DB + type for a possible future "Date Found" filter/column on a Matched/
// Saved view (decided 2026-06-26 to keep both dates). It is NOT displayed on the
// live board. If nothing uses it by the end of the build, drop it (column + this
// field) — see progress-tracker.md feature 11.
export type Job = {
  id: string;
  company: string;
  title: string;
  location: string;
  salary: string;
  matchScore: number | null;
  source: JobSource;
  postedAt: string;
  foundAt?: string;
};

export type SelectOption = {
  value: string;
  label: string;
};

export type FeatureItem = {
  title: string;
  description: string;
  highlight?: boolean;
};
