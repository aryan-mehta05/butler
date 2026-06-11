"use client";

import { useState, type JSX } from "react";
import { Plus } from "lucide-react";
import { CompletionIndicator } from "@/components/profile/CompletionIndicator";
import { ConnectedAccounts } from "@/components/profile/ConnectedAccounts";
import { ResumeUpload } from "@/components/profile/ResumeUpload";
import { Field } from "@/components/profile/Field";
import { SelectField } from "@/components/profile/SelectField";
import { TagInput } from "@/components/profile/TagInput";
import { WorkExperienceItem } from "@/components/profile/WorkExperienceItem";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type {
  Education,
  ProfileFormState,
  SelectOption,
  WorkExperience,
} from "@/types";

const WORK_AUTH_OPTIONS: SelectOption[] = [
  { value: "citizen", label: "Citizen" },
  { value: "permanent_resident", label: "Permanent Resident" },
  { value: "visa_required", label: "Visa Required" },
];

const EXPERIENCE_OPTIONS: SelectOption[] = [
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid" },
  { value: "senior", label: "Senior" },
  { value: "lead", label: "Lead" },
];

const REMOTE_OPTIONS: SelectOption[] = [
  { value: "any", label: "Any" },
  { value: "remote", label: "Remote" },
  { value: "onsite", label: "Onsite" },
  { value: "hybrid", label: "Hybrid" },
];

const DEGREE_OPTIONS: SelectOption[] = [
  { value: "high_school", label: "High School" },
  { value: "associate", label: "Associate" },
  { value: "bachelor", label: "Bachelor's" },
  { value: "master", label: "Master's" },
  { value: "phd", label: "PhD" },
  { value: "other", label: "Other" },
];

const MAX_ROLES = 3;

// Mock profile shown while the form has no save/load logic (feature 06).
// Filled where the design shows real values; left empty (placeholder) for the
// fields the "needs attention" banner reports as missing.
const INITIAL_STATE: ProfileFormState = {
  fullName: "Faizan Ali",
  email: "faizan@aimastery.pro",
  phone: "",
  location: "",
  linkedinUrl: "https://linkedin.com/in/faizan",
  portfolioUrl: "https://github.com/aimastery",
  workAuthorization: "citizen",
  currentTitle: "Frontend Engineer",
  experienceLevel: "junior",
  yearsExperience: "4",
  skills: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
  industries: [],
  workExperience: [
    {
      id: "role-1",
      company: "Vercel",
      title: "Frontend Engineer",
      startDate: "January 2022",
      endDate: "",
      current: true,
      responsibilities:
        "Built Next.js features and optimized web state. Led a team of 3 developers.",
    },
  ],
  education: {
    degree: "high_school",
    field: "Computer Science",
    institution: "",
    graduationYear: "",
  },
  jobTitlesSeeking: "Frontend Engineer, React Developer",
  remotePreference: "any",
  salaryExpectation: "",
  preferredLocations: "",
};

function emptyRole(): WorkExperience {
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

export function ProfileForm(): JSX.Element {
  const [form, setForm] = useState<ProfileFormState>(INITIAL_STATE);

  const set = <K extends keyof ProfileFormState>(
    key: K,
    value: ProfileFormState[K],
  ): void => setForm((prev) => ({ ...prev, [key]: value }));

  const addTag = (key: "skills" | "industries", tag: string): void =>
    setForm((prev) =>
      prev[key].includes(tag)
        ? prev
        : { ...prev, [key]: [...prev[key], tag] },
    );

  const removeTag = (key: "skills" | "industries", tag: string): void =>
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].filter((item) => item !== tag),
    }));

  const setEducation = (partial: Partial<Education>): void =>
    setForm((prev) => ({ ...prev, education: { ...prev.education, ...partial } }));

  const addRole = (): void =>
    setForm((prev) =>
      prev.workExperience.length >= MAX_ROLES
        ? prev
        : { ...prev, workExperience: [...prev.workExperience, emptyRole()] },
    );

  const updateRole = (id: string, next: WorkExperience): void =>
    setForm((prev) => ({
      ...prev,
      workExperience: prev.workExperience.map((role) =>
        role.id === id ? next : role,
      ),
    }));

  const removeRole = (id: string): void =>
    setForm((prev) => ({
      ...prev,
      workExperience: prev.workExperience.filter((role) => role.id !== id),
    }));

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

  const percent = Math.round(
    (tracked.filter((item) => item.done).length / tracked.length) * 100,
  );
  const missing = tracked.filter((item) => !item.done).map((item) => item.label);

  return (
    <div className="flex flex-col gap-6">
      {missing.length > 0 ? (
        <CompletionIndicator percent={percent} missing={missing} />
      ) : null}

      <ConnectedAccounts />

      <ResumeUpload />

      <Card>
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-text-primary">
            Profile Information
          </h2>
          <p className="text-sm text-text-secondary">
            This context is used to accurately represent you to agent
            interactions.
          </p>
        </div>

        <div className="mt-6 flex flex-col divide-y divide-border">
          <div className="flex flex-col gap-4 pb-8">
            <h3 className="text-sm font-semibold text-text-primary">
              Personal Info
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Full Name"
                value={form.fullName}
                onChange={(value) => set("fullName", value)}
                placeholder="Your full name"
              />
              <Field
                label="Email"
                type="email"
                value={form.email}
                onChange={(value) => set("email", value)}
                disabled
              />
              <Field
                label="Phone Number"
                value={form.phone}
                onChange={(value) => set("phone", value)}
                placeholder="+1 (555) 000-0000"
              />
              <Field
                label="Location"
                value={form.location}
                onChange={(value) => set("location", value)}
                placeholder="City, Country"
              />
              <Field
                label="LinkedIn URL"
                value={form.linkedinUrl}
                onChange={(value) => set("linkedinUrl", value)}
                placeholder="https://linkedin.com/in/username"
              />
              <Field
                label="Portfolio / GitHub"
                value={form.portfolioUrl}
                onChange={(value) => set("portfolioUrl", value)}
                placeholder="https://github.com/username"
              />
              <SelectField
                label="Work Authorization"
                value={form.workAuthorization}
                onChange={(value) => set("workAuthorization", value)}
                options={WORK_AUTH_OPTIONS}
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 py-8">
            <h3 className="text-sm font-semibold text-text-primary">
              Professional Info
            </h3>
            <Field
              label="Current/Recent Job Title"
              value={form.currentTitle}
              onChange={(value) => set("currentTitle", value)}
              placeholder="E.g. Frontend Engineer"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField
                label="Experience Level"
                value={form.experienceLevel}
                onChange={(value) => set("experienceLevel", value)}
                options={EXPERIENCE_OPTIONS}
              />
              <Field
                label="Years of Experience"
                type="number"
                value={form.yearsExperience}
                onChange={(value) => set("yearsExperience", value)}
                placeholder="0"
              />
            </div>
            <TagInput
              label="Skills"
              tags={form.skills}
              onAdd={(tag) => addTag("skills", tag)}
              onRemove={(tag) => removeTag("skills", tag)}
              placeholder="Add a skill"
            />
            <TagInput
              label="Industries Worked In (Optional)"
              tags={form.industries}
              onAdd={(tag) => addTag("industries", tag)}
              onRemove={(tag) => removeTag("industries", tag)}
              placeholder="E.g. FinTech, Healthcare"
            />
          </div>

          <div className="flex flex-col gap-4 py-8">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-text-primary">
                Work Experience
              </h3>
              {form.workExperience.length < MAX_ROLES ? (
                <Button
                  variant="link"
                  type="button"
                  onClick={addRole}
                  icon={<Plus className="h-4 w-4" aria-hidden="true" />}
                >
                  Add role
                </Button>
              ) : null}
            </div>
            {form.workExperience.map((role) => (
              <WorkExperienceItem
                key={role.id}
                value={role}
                onChange={(next) => updateRole(role.id, next)}
                onRemove={() => removeRole(role.id)}
                canRemove={form.workExperience.length > 1}
              />
            ))}
          </div>

          <div className="flex flex-col gap-4 py-8">
            <h3 className="text-sm font-semibold text-text-primary">
              Education
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField
                label="Highest Degree"
                value={form.education.degree}
                onChange={(value) => setEducation({ degree: value })}
                options={DEGREE_OPTIONS}
              />
              <Field
                label="Field of Study"
                value={form.education.field}
                onChange={(value) => setEducation({ field: value })}
                placeholder="E.g. Computer Science"
              />
              <Field
                label="Institution Name"
                value={form.education.institution}
                onChange={(value) => setEducation({ institution: value })}
                placeholder="E.g. State University"
              />
              <Field
                label="Graduation Year"
                value={form.education.graduationYear}
                onChange={(value) => setEducation({ graduationYear: value })}
                placeholder="YYYY"
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 pt-8">
            <h3 className="text-sm font-semibold text-text-primary">
              Job Preferences
            </h3>
            <Field
              label="Job Titles Seeking"
              value={form.jobTitlesSeeking}
              onChange={(value) => set("jobTitlesSeeking", value)}
              placeholder="E.g. Frontend Engineer, React Developer"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField
                label="Remote Preference"
                value={form.remotePreference}
                onChange={(value) => set("remotePreference", value)}
                options={REMOTE_OPTIONS}
              />
              <Field
                label="Salary Expectation (Optional)"
                value={form.salaryExpectation}
                onChange={(value) => set("salaryExpectation", value)}
                placeholder="E.g. $120k"
              />
            </div>
            <Field
              label="Preferred Locations (Optional)"
              value={form.preferredLocations}
              onChange={(value) => set("preferredLocations", value)}
              placeholder="E.g. New York, London"
            />
          </div>
        </div>
      </Card>

      <Button variant="primary" size="block" fullWidth type="button">
        Save Profile
      </Button>
    </div>
  );
}
