import { insforge } from "@/lib/insforge-client";
import type { Education, ProfileFormState, WorkExperience } from "@/types";

// Client-side profile data access. Auth is client-session (the browser SDK
// holds the access token and attaches it to every request), and there is no
// server-readable token, so user-scoped profile reads/writes run here against
// the authenticated browser client — RLS resolves auth.uid() from the session.
// Keeps DB logic out of the component (the boundary code-standards intends).

const RESUME_BUCKET = "resumes";
const MAX_ROLES = 3;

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
    startDate: "",
    endDate: "",
    current: false,
    responsibilities: "",
  };
}

function emptyEducation(): Education {
  return {
    degree: SELECT_DEFAULTS.degree,
    field: "",
    institution: "",
    graduationYear: "",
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
    education: emptyEducation(),
    jobTitlesSeeking: "",
    remotePreference: SELECT_DEFAULTS.remotePreference,
    salaryExpectation: "",
    preferredLocations: "",
  };
}

export function computeCompletion(form: ProfileFormState): CompletionResult {
  const educationComplete = Boolean(
    form.education.degree &&
      form.education.field.trim() &&
      form.education.institution.trim() &&
      form.education.graduationYear.trim(),
  );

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
  education: Education | null;
  job_titles_seeking: string[] | null;
  remote_preference: string | null;
  salary_expectation: string | null;
  preferred_locations: string[] | null;
  resume_pdf_url: string | null;
};

function normalizeRole(role: WorkExperience): WorkExperience {
  return {
    id: role.id || crypto.randomUUID(),
    company: role.company ?? "",
    title: role.title ?? "",
    startDate: role.startDate ?? "",
    endDate: role.endDate ?? "",
    current: Boolean(role.current),
    responsibilities: role.responsibilities ?? "",
  };
}

function fromRow(row: ProfileRow, email: string): ProfileFormState {
  const roles = (row.work_experience ?? []).map(normalizeRole);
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
    workExperience: roles,
    education: row.education ?? emptyEducation(),
    jobTitlesSeeking: joinList(row.job_titles_seeking),
    remotePreference: row.remote_preference ?? SELECT_DEFAULTS.remotePreference,
    salaryExpectation: row.salary_expectation ?? "",
    preferredLocations: joinList(row.preferred_locations),
  };
}

function toRow(
  userId: string,
  form: ProfileFormState,
  resumePdfUrl: string | null,
  completion: CompletionResult,
): ProfileRow & {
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
    job_titles_seeking: splitList(form.jobTitlesSeeking),
    remote_preference: form.remotePreference,
    salary_expectation: form.salaryExpectation.trim(),
    preferred_locations: splitList(form.preferredLocations),
    resume_pdf_url: resumePdfUrl,
    is_complete: completion.isComplete,
    completion_percent: completion.percent,
    missing_fields: completion.missing,
  };
}

export type LoadProfileResult = {
  form: ProfileFormState | null;
  resumePdfUrl: string | null;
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
      return { form: null, resumePdfUrl: null, error: "Could not load profile." };
    }
    // The SDK query builder is untyped (any); narrow to our known row shape.
    const row = data as ProfileRow | null;
    if (!row) return { form: null, resumePdfUrl: null, error: null };

    return {
      form: fromRow(row, email),
      resumePdfUrl: row.resume_pdf_url ?? null,
      error: null,
    };
  } catch (err: unknown) {
    console.error("[lib/profile/load]", err);
    return { form: null, resumePdfUrl: null, error: "Could not load profile." };
  }
}

export type SaveProfileResult = {
  success: boolean;
  error: string | null;
  resumePdfUrl: string | null;
  completion: CompletionResult;
};

export async function saveProfile(
  userId: string,
  form: ProfileFormState,
  options: { resumeFile?: File | null; existingResumeUrl?: string | null } = {},
): Promise<SaveProfileResult> {
  const completion = computeCompletion(form);
  let resumePdfUrl = options.existingResumeUrl ?? null;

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
          resumePdfUrl,
          completion,
        };
      }
      resumePdfUrl = data.url;
    }

    const { error } = await insforge.database
      .from("profiles")
      .upsert(toRow(userId, form, resumePdfUrl, completion), {
        onConflict: "id",
      });

    if (error) {
      console.error("[lib/profile/save]", error);
      return {
        success: false,
        error: "Could not save your profile. Please try again.",
        resumePdfUrl,
        completion,
      };
    }

    return { success: true, error: null, resumePdfUrl, completion };
  } catch (err: unknown) {
    console.error("[lib/profile/save]", err);
    return {
      success: false,
      error: "Could not save your profile. Please try again.",
      resumePdfUrl,
      completion,
    };
  }
}

export { MAX_ROLES };
