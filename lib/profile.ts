import { insforge } from "@/lib/insforge-client";
import type {
  Education,
  ExtractedProfile,
  Leadership,
  Project,
  ProfileFormState,
  ResumeContent,
  WorkExperience,
} from "@/types";

// Client-side profile data access. Auth is client-session (the browser SDK
// holds the access token and attaches it to every request), and there is no
// server-readable token, so user-scoped profile reads/writes run here against
// the authenticated browser client — RLS resolves auth.uid() from the session.
// Keeps DB logic out of the component (the boundary code-standards intends).

const RESUME_BUCKET = "resumes";
// Per-section entry caps (UI sanity; 08's resume toggles handle single-page fit).
const MAX_ROLES = 3;
const MAX_EDUCATION = 3;
const MAX_PROJECTS = 4;
const MAX_LEADERSHIP = 3;

const SELECT_DEFAULTS = {
  workAuthorization: "citizen",
  experienceLevel: "junior",
  remotePreference: "any",
  degree: "high_school",
} as const;

export type CompletionResult = {
  percent: number;
  missing: string[];
  isComplete: boolean;
};

export function emptyRole(): WorkExperience {
  return {
    id: crypto.randomUUID(),
    company: "",
    title: "",
    location: "",
    startDate: "",
    endDate: "",
    current: false,
    responsibilities: "",
  };
}

export function emptyEducation(): Education {
  return {
    id: crypto.randomUUID(),
    degree: SELECT_DEFAULTS.degree,
    field: "",
    institution: "",
    location: "",
    graduationYear: "",
    highlights: "",
  };
}

export function emptyProject(): Project {
  return {
    id: crypto.randomUUID(),
    name: "",
    technologies: "",
    link: "",
    bullets: "",
  };
}

export function emptyLeadership(): Leadership {
  return {
    id: crypto.randomUUID(),
    organization: "",
    role: "",
    location: "",
    startDate: "",
    endDate: "",
    current: false,
    responsibilities: "",
  };
}

export function emptyProfile(email: string): ProfileFormState {
  return {
    fullName: "",
    email,
    phone: "",
    location: "",
    linkedinUrl: "",
    portfolioUrl: "",
    workAuthorization: SELECT_DEFAULTS.workAuthorization,
    currentTitle: "",
    experienceLevel: SELECT_DEFAULTS.experienceLevel,
    yearsExperience: "",
    skills: [],
    industries: [],
    workExperience: [],
    education: [],
    projects: [],
    leadership: [],
    jobTitlesSeeking: "",
    remotePreference: SELECT_DEFAULTS.remotePreference,
    salaryExpectation: "",
    preferredLocations: "",
  };
}

// One complete education entry = degree + field + institution + grad year.
function isEducationEntryComplete(entry: Education): boolean {
  return Boolean(
    entry.degree &&
      entry.field.trim() &&
      entry.institution.trim() &&
      entry.graduationYear.trim(),
  );
}

export function computeCompletion(form: ProfileFormState): CompletionResult {
  // Education complete = at least one fully-filled entry. Projects + leadership
  // are optional and intentionally NOT tracked (they don't gate completion).
  const educationComplete = form.education.some(isEducationEntryComplete);

  const tracked: { label: string; done: boolean }[] = [
    { label: "Full Name", done: Boolean(form.fullName.trim()) },
    { label: "Email", done: Boolean(form.email.trim()) },
    { label: "Phone", done: Boolean(form.phone.trim()) },
    { label: "Location", done: Boolean(form.location.trim()) },
    { label: "LinkedIn", done: Boolean(form.linkedinUrl.trim()) },
    { label: "Job Title", done: Boolean(form.currentTitle.trim()) },
    { label: "Experience Level", done: Boolean(form.experienceLevel.trim()) },
    { label: "Skills", done: form.skills.length > 0 },
    {
      label: "Work Experience",
      done: form.workExperience.some(
        (role) => role.company.trim() && role.title.trim(),
      ),
    },
    { label: "Education", done: educationComplete },
  ];

  const done = tracked.filter((item) => item.done).length;
  return {
    percent: Math.round((done / tracked.length) * 100),
    missing: tracked.filter((item) => !item.done).map((item) => item.label),
    isComplete: tracked.every((item) => item.done),
  };
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function joinList(value: string[] | null | undefined): string {
  return (value ?? []).join(", ");
}

// Snake_case shape of the `profiles` row we read/write (subset we own).
type ProfileRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  work_authorization: string | null;
  current_title: string | null;
  experience_level: string | null;
  years_experience: number | null;
  skills: string[] | null;
  industries: string[] | null;
  work_experience: WorkExperience[] | null;
  education: Education[] | null;
  projects: Project[] | null;
  leadership: Leadership[] | null;
  job_titles_seeking: string[] | null;
  remote_preference: string | null;
  salary_expectation: string | null;
  preferred_locations: string[] | null;
  resume_pdf_url: string | null;
  // Storage key of the resume generated from the profile (feature 08). Written
  // directly by the generate flow, never from saveProfile — so toRow omits it.
  generated_resume_url: string | null;
  // The editable ResumeContent that produced the generated PDF (feature 08c),
  // so "Edit generated resume" reopens it exactly without a fresh GPT draft.
  // Written only by the generate flow — toRow omits it too.
  generated_resume_content: ResumeContent | null;
};

function normalizeRole(role: WorkExperience): WorkExperience {
  return {
    id: role.id || crypto.randomUUID(),
    company: role.company ?? "",
    title: role.title ?? "",
    location: role.location ?? "",
    startDate: role.startDate ?? "",
    endDate: role.endDate ?? "",
    current: Boolean(role.current),
    responsibilities: role.responsibilities ?? "",
  };
}

function normalizeLeadership(item: Leadership): Leadership {
  return {
    id: item.id || crypto.randomUUID(),
    organization: item.organization ?? "",
    role: item.role ?? "",
    location: item.location ?? "",
    startDate: item.startDate ?? "",
    endDate: item.endDate ?? "",
    current: Boolean(item.current),
    responsibilities: item.responsibilities ?? "",
  };
}

function normalizeProject(item: Project): Project {
  return {
    id: item.id || crypto.randomUUID(),
    name: item.name ?? "",
    technologies: item.technologies ?? "",
    link: item.link ?? "",
    bullets: item.bullets ?? "",
  };
}

function normalizeEducation(item: Education): Education {
  return {
    id: item.id || crypto.randomUUID(),
    degree: item.degree || SELECT_DEFAULTS.degree,
    field: item.field ?? "",
    institution: item.institution ?? "",
    location: item.location ?? "",
    graduationYear: item.graduationYear ?? "",
    highlights: item.highlights ?? "",
  };
}

function fromRow(row: ProfileRow, email: string): ProfileFormState {
  return {
    fullName: row.full_name ?? "",
    email,
    phone: row.phone ?? "",
    location: row.location ?? "",
    linkedinUrl: row.linkedin_url ?? "",
    portfolioUrl: row.portfolio_url ?? "",
    workAuthorization: row.work_authorization ?? SELECT_DEFAULTS.workAuthorization,
    currentTitle: row.current_title ?? "",
    experienceLevel: row.experience_level ?? SELECT_DEFAULTS.experienceLevel,
    yearsExperience:
      row.years_experience != null ? String(row.years_experience) : "",
    skills: row.skills ?? [],
    industries: row.industries ?? [],
    workExperience: (row.work_experience ?? []).map(normalizeRole),
    education: (row.education ?? []).map(normalizeEducation),
    projects: (row.projects ?? []).map(normalizeProject),
    leadership: (row.leadership ?? []).map(normalizeLeadership),
    jobTitlesSeeking: joinList(row.job_titles_seeking),
    remotePreference: row.remote_preference ?? SELECT_DEFAULTS.remotePreference,
    salaryExpectation: row.salary_expectation ?? "",
    preferredLocations: joinList(row.preferred_locations),
  };
}

function toRow(
  userId: string,
  form: ProfileFormState,
  resumeKey: string | null,
  completion: CompletionResult,
): Omit<ProfileRow, "generated_resume_url" | "generated_resume_content"> & {
  is_complete: boolean;
  completion_percent: number;
  missing_fields: string[];
} {
  const years = Number.parseInt(form.yearsExperience, 10);
  return {
    id: userId,
    full_name: form.fullName.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    location: form.location.trim(),
    linkedin_url: form.linkedinUrl.trim(),
    portfolio_url: form.portfolioUrl.trim(),
    work_authorization: form.workAuthorization,
    current_title: form.currentTitle.trim(),
    experience_level: form.experienceLevel,
    years_experience: Number.isNaN(years) ? null : years,
    skills: form.skills,
    industries: form.industries,
    work_experience: form.workExperience,
    education: form.education,
    projects: form.projects,
    leadership: form.leadership,
    job_titles_seeking: splitList(form.jobTitlesSeeking),
    remote_preference: form.remotePreference,
    salary_expectation: form.salaryExpectation.trim(),
    preferred_locations: splitList(form.preferredLocations),
    // resume_pdf_url holds the deterministic storage KEY ({userId}/resume.pdf),
    // not a URL — the bucket is private, so the returned upload `url` is not a
    // usable link (it can come back empty). The key drives existence + preview.
    resume_pdf_url: resumeKey,
    is_complete: completion.isComplete,
    completion_percent: completion.percent,
    missing_fields: completion.missing,
  };
}

export type LoadProfileResult = {
  form: ProfileFormState | null;
  // Storage key of the uploaded resume ({userId}/resume.pdf), or null if none.
  resumeKey: string | null;
  // Storage key of the generated resume, or null.
  generatedResumeKey: string | null;
  // Editable content behind the generated resume (08c), for re-editing without a
  // fresh draft. Null for rows generated before this column existed.
  generatedResumeContent: ResumeContent | null;
  error: string | null;
};

export async function loadProfile(
  userId: string,
  email: string,
): Promise<LoadProfileResult> {
  try {
    const { data, error } = await insforge.database
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      console.error("[lib/profile/load]", error);
      return {
        form: null,
        resumeKey: null,
        generatedResumeKey: null,
        generatedResumeContent: null,
        error: "Could not load profile.",
      };
    }
    // The SDK query builder is untyped (any); narrow to our known row shape.
    const row = data as ProfileRow | null;
    if (!row) {
      return {
        form: null,
        resumeKey: null,
        generatedResumeKey: null,
        generatedResumeContent: null,
        error: null,
      };
    }

    return {
      form: fromRow(row, email),
      resumeKey: row.resume_pdf_url ?? null,
      generatedResumeKey: row.generated_resume_url ?? null,
      generatedResumeContent: row.generated_resume_content ?? null,
      error: null,
    };
  } catch (err: unknown) {
    console.error("[lib/profile/load]", err);
    return {
      form: null,
      resumeKey: null,
      generatedResumeKey: null,
      generatedResumeContent: null,
      error: "Could not load profile.",
    };
  }
}

export type SaveProfileResult = {
  success: boolean;
  error: string | null;
  resumeKey: string | null;
  completion: CompletionResult;
};

export async function saveProfile(
  userId: string,
  form: ProfileFormState,
  options: { resumeFile?: File | null; existingResumeKey?: string | null } = {},
): Promise<SaveProfileResult> {
  const completion = computeCompletion(form);
  let resumeKey = options.existingResumeKey ?? null;

  try {
    if (options.resumeFile) {
      const path = `${userId}/resume.pdf`;
      const bucket = insforge.storage.from(RESUME_BUCKET);
      // No upsert option on upload() and same-key uploads auto-rename, so
      // clear the previous object first to keep the path deterministic.
      await bucket.remove(path);
      const { data, error } = await bucket.upload(path, options.resumeFile);
      if (error || !data) {
        console.error("[lib/profile/upload]", error);
        return {
          success: false,
          error: "Could not upload your resume. Please try again.",
          resumeKey,
          completion,
        };
      }
      // Store the deterministic path we uploaded to, not data.url — a private
      // bucket's returned url is not a usable link. download(key) round-trips.
      resumeKey = path;
    }

    const { error } = await insforge.database
      .from("profiles")
      .upsert(toRow(userId, form, resumeKey, completion), {
        onConflict: "id",
      });

    if (error) {
      console.error("[lib/profile/save]", error);
      return {
        success: false,
        error: "Could not save your profile. Please try again.",
        resumeKey,
        completion,
      };
    }

    return { success: true, error: null, resumeKey, completion };
  } catch (err: unknown) {
    console.error("[lib/profile/save]", err);
    return {
      success: false,
      error: "Could not save your profile. Please try again.",
      resumeKey,
      completion,
    };
  }
}

// Fetch the saved resume for in-browser preview. The bucket is private, so we
// authenticate via the live session and pull the bytes as a Blob; the caller
// turns it into an object URL and opens it. Re-typed as application/pdf so the
// browser renders it inline instead of forcing a download.
export async function downloadResume(
  key: string,
): Promise<{ blob: Blob | null; error: string | null }> {
  try {
    const { data, error } = await insforge.storage
      .from(RESUME_BUCKET)
      .download(key);

    if (error || !data) {
      console.error("[lib/profile/download]", error);
      return { blob: null, error: "Could not open your resume. Please try again." };
    }

    return { blob: new Blob([data], { type: "application/pdf" }), error: null };
  } catch (err: unknown) {
    console.error("[lib/profile/download]", err);
    return { blob: null, error: "Could not open your resume. Please try again." };
  }
}

// ── Resume extraction (feature 07) ──────────────────────────────────────────

export type ExtractProfileResult = {
  data: ExtractedProfile | null;
  error: string | null;
};

// Send the resume PDF bytes to our stateless extraction route and get back the
// structured (already-validated) profile shape. Under the client-session model
// the route can't read Storage itself, so the browser supplies the bytes: a
// freshly-staged File directly, or the stored resume fetched via download(key).
export async function extractProfileFromResume(source: {
  file?: File | null;
  key?: string | null;
}): Promise<ExtractProfileResult> {
  let blob: Blob | null = source.file ?? null;
  if (!blob && source.key) {
    const { blob: downloaded, error } = await downloadResume(source.key);
    if (!downloaded) {
      return { data: null, error: error ?? "Could not read your resume." };
    }
    blob = downloaded;
  }
  if (!blob) {
    return { data: null, error: "Upload a resume to extract from first." };
  }

  try {
    const body = new FormData();
    body.append("resume", blob, "resume.pdf");
    const response = await fetch("/api/resume/extract", { method: "POST", body });
    // The route returns { data, error } on both success and handled failures.
    const json = (await response.json()) as ExtractProfileResult;
    return json;
  } catch (err: unknown) {
    console.error("[lib/profile/extract]", err);
    return {
      data: null,
      error: "Could not extract your resume. Please try again.",
    };
  }
}

// Editable profile keys that extraction can fill — drives the review modal and
// the merge below. `email` is intentionally excluded (locked to the auth user).
export const EXTRACTABLE_KEYS = [
  "fullName",
  "phone",
  "location",
  "linkedinUrl",
  "portfolioUrl",
  "workAuthorization",
  "currentTitle",
  "experienceLevel",
  "yearsExperience",
  "skills",
  "industries",
  "workExperience",
  "education",
  "projects",
  "leadership",
  "jobTitlesSeeking",
  "remotePreference",
  "salaryExpectation",
  "preferredLocations",
] as const satisfies readonly (keyof ExtractedProfile)[];

export type ExtractableKey = (typeof EXTRACTABLE_KEYS)[number];

// Keys the extractor actually returned a value for, in display order.
export function extractedKeys(extracted: ExtractedProfile): ExtractableKey[] {
  return EXTRACTABLE_KEYS.filter((key) => extracted[key] !== undefined);
}

// Stamp a fresh client id onto each id-less extracted entry, capped per section.
function withIds<T>(entries: readonly T[] | undefined, cap: number): (T & { id: string })[] {
  return (entries ?? [])
    .slice(0, cap)
    .map((entry) => ({ ...entry, id: crypto.randomUUID() }));
}

// Apply only the accepted extracted fields onto the current form. Fields not
// accepted (or never extracted) keep their current value — never blanked. The
// entry-array sections get fresh ids + the per-section cap applied here.
export function mergeExtractedProfile(
  current: ProfileFormState,
  extracted: ExtractedProfile,
  acceptedKeys: readonly ExtractableKey[],
): ProfileFormState {
  const next: ProfileFormState = { ...current };
  for (const key of acceptedKeys) {
    if (extracted[key] === undefined) continue;
    if (key === "workExperience") {
      next.workExperience = withIds(extracted.workExperience, MAX_ROLES);
    } else if (key === "education") {
      next.education = withIds(extracted.education, MAX_EDUCATION).map(
        normalizeEducation,
      );
    } else if (key === "projects") {
      next.projects = withIds(extracted.projects, MAX_PROJECTS);
    } else if (key === "leadership") {
      next.leadership = withIds(extracted.leadership, MAX_LEADERSHIP);
    } else {
      // Remaining keys are scalar/array fields that share names + types with
      // ProfileFormState; assign through a narrowed any to satisfy the union.
      (next as Record<string, unknown>)[key] = extracted[key];
    }
  }
  return next;
}

// True when no editable field carries user data yet (ignoring the always-present
// email and the defaulted select values). Drives populate-directly vs review.
export function isProfileEmpty(form: ProfileFormState): boolean {
  const text = [
    form.fullName,
    form.phone,
    form.location,
    form.linkedinUrl,
    form.portfolioUrl,
    form.currentTitle,
    form.yearsExperience,
    form.salaryExpectation,
    form.jobTitlesSeeking,
    form.preferredLocations,
  ];
  if (text.some((value) => value.trim())) return false;
  if (form.skills.length > 0 || form.industries.length > 0) return false;
  if (form.projects.length > 0 || form.leadership.length > 0) return false;
  if (form.workExperience.some((role) => role.company.trim() || role.title.trim())) {
    return false;
  }
  if (
    form.education.some(
      (e) => e.field.trim() || e.institution.trim() || e.graduationYear.trim(),
    )
  ) {
    return false;
  }
  return true;
}

export { MAX_ROLES, MAX_EDUCATION, MAX_PROJECTS, MAX_LEADERSHIP };
