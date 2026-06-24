export type WorkExperience = {
  id: string;
  company: string;
  title: string;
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

export type SelectOption = {
  value: string;
  label: string;
};

export type FeatureItem = {
  title: string;
  description: string;
  highlight?: boolean;
};
