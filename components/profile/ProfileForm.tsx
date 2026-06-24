"use client";

import { useEffect, useRef, useState, type JSX } from "react";
import { CircleAlert, Plus } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AuthSpinner } from "@/components/auth/AuthSpinner";
import { CompletionIndicator } from "@/components/profile/CompletionIndicator";
import { ConnectedAccounts } from "@/components/profile/ConnectedAccounts";
import { ResumeUpload, type ResumeStatus } from "@/components/profile/ResumeUpload";
import { Field } from "@/components/profile/Field";
import { PhoneField } from "@/components/profile/PhoneField";
import { SelectField } from "@/components/profile/SelectField";
import { TagInput } from "@/components/profile/TagInput";
import { WorkExperienceCard } from "@/components/profile/WorkExperienceCard";
import { WorkExperienceModal } from "@/components/profile/WorkExperienceModal";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Combobox } from "@/components/ui/Combobox";
import { MultiSelect } from "@/components/ui/MultiSelect";
import { trackProfileCompleted } from "@/lib/analytics";
import {
  DEGREE_OPTIONS,
  EXPERIENCE_OPTIONS,
  INDUSTRIES,
  REMOTE_OPTIONS,
  WORK_AUTHORIZATION_OPTIONS,
} from "@/lib/options";
import {
  MAX_ROLES,
  computeCompletion,
  downloadResume,
  emptyProfile,
  loadProfile,
  saveProfile,
} from "@/lib/profile";
import { US_UNIVERSITIES } from "@/lib/universities";
import type { Education, ProfileFormState, WorkExperience } from "@/types";

function isEducationComplete(education: Education): boolean {
  return Boolean(
    education.degree &&
      education.field.trim() &&
      education.institution.trim() &&
      education.graduationYear.trim(),
  );
}

export function ProfileForm(): JSX.Element {
  const { user } = useAuth();

  const [form, setForm] = useState<ProfileFormState>(() => emptyProfile(""));
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [profileStatus, setProfileStatus] = useState<ResumeStatus | null>(null);
  const [showErrors, setShowErrors] = useState<boolean>(false);
  const [stagedResume, setStagedResume] = useState<File | null>(null);
  const [existingResumeKey, setExistingResumeKey] = useState<string | null>(null);
  const [savingResume, setSavingResume] = useState<boolean>(false);
  const [viewingResume, setViewingResume] = useState<boolean>(false);
  const [resumeStatus, setResumeStatus] = useState<ResumeStatus | null>(null);
  // Original filename of a resume saved this session (lost across reloads).
  const [savedFileName, setSavedFileName] = useState<string | null>(null);
  // Snapshot of the last-persisted form, for the "no changes to save" guard.
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingRole, setEditingRole] = useState<WorkExperience | null>(null);
  const completedFired = useRef<boolean>(false);

  useEffect(() => {
    if (!user) return;
    let active = true;

    loadProfile(user.id, user.email ?? "").then((result) => {
      if (!active) return;
      const next = result.form ?? emptyProfile(user.email ?? "");
      setForm(next);
      setExistingResumeKey(result.resumeKey);
      setLastSavedSnapshot(JSON.stringify(next));
      completedFired.current = computeCompletion(next).isComplete;
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [user]);

  // Status lines behave like notifications — auto-dismiss after a few seconds.
  // (Inline required-field errors live in `errors` and persist independently.)
  useEffect(() => {
    if (!profileStatus) return;
    const timer = setTimeout(() => setProfileStatus(null), 5000);
    return () => clearTimeout(timer);
  }, [profileStatus]);

  useEffect(() => {
    if (!resumeStatus) return;
    const timer = setTimeout(() => setResumeStatus(null), 5000);
    return () => clearTimeout(timer);
  }, [resumeStatus]);

  const set = <K extends keyof ProfileFormState>(
    key: K,
    value: ProfileFormState[K],
  ): void => setForm((prev) => ({ ...prev, [key]: value }));

  const addSkill = (tag: string): void =>
    setForm((prev) =>
      prev.skills.includes(tag)
        ? prev
        : { ...prev, skills: [...prev.skills, tag] },
    );

  const removeSkill = (tag: string): void =>
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((item) => item !== tag),
    }));

  const setEducation = (partial: Partial<Education>): void =>
    setForm((prev) => ({ ...prev, education: { ...prev.education, ...partial } }));

  const upsertRole = (role: WorkExperience): void => {
    setForm((prev) => {
      const exists = prev.workExperience.some((r) => r.id === role.id);
      if (exists) {
        return {
          ...prev,
          workExperience: prev.workExperience.map((r) =>
            r.id === role.id ? role : r,
          ),
        };
      }
      if (prev.workExperience.length >= MAX_ROLES) return prev;
      return { ...prev, workExperience: [...prev.workExperience, role] };
    });
    setModalOpen(false);
  };

  const deleteRole = async (id: string): Promise<void> => {
    if (!user) return;
    const next: ProfileFormState = {
      ...form,
      workExperience: form.workExperience.filter((role) => role.id !== id),
    };
    setForm(next);
    setSaving(true);
    setProfileStatus(null);
    const result = await saveProfile(user.id, next, { existingResumeKey });
    if (result.success) {
      setExistingResumeKey(result.resumeKey);
      setLastSavedSnapshot(JSON.stringify(next));
      setProfileStatus({ text: "Profile saved.", tone: "success" });
    } else {
      setProfileStatus({
        text: result.error ?? "Could not save your profile.",
        tone: "error",
      });
    }
    setSaving(false);
  };

  // Dirty when the form differs from the last save, or a resume is staged.
  const isDirty =
    JSON.stringify(form) !== lastSavedSnapshot || stagedResume !== null;

  const handleSave = async (): Promise<void> => {
    if (!user) return;
    if (!isDirty) {
      setProfileStatus({
        text: "Profile already saved — no changes to save.",
        tone: "error",
      });
      return;
    }
    setShowErrors(true);
    setSaving(true);
    setProfileStatus(null);

    const result = await saveProfile(user.id, form, {
      resumeFile: stagedResume,
      existingResumeKey,
    });

    if (result.success) {
      if (stagedResume) setSavedFileName(stagedResume.name);
      setExistingResumeKey(result.resumeKey);
      setStagedResume(null);
      setLastSavedSnapshot(JSON.stringify(form));
      setProfileStatus({ text: "Profile saved.", tone: "success" });
      if (result.completion.isComplete && !completedFired.current) {
        completedFired.current = true;
        trackProfileCompleted();
      }
    } else {
      setProfileStatus({
        text: result.error ?? "Could not save your profile.",
        tone: "error",
      });
    }
    setSaving(false);
  };

  // Persist just the staged resume, independent of the bottom Save Profile.
  const handleSaveResume = async (): Promise<void> => {
    if (!user) return;
    if (!stagedResume) {
      setResumeStatus({ text: "File already uploaded.", tone: "error" });
      return;
    }
    setSavingResume(true);
    setResumeStatus(null);
    const result = await saveProfile(user.id, form, {
      resumeFile: stagedResume,
      existingResumeKey,
    });
    if (result.success) {
      setSavedFileName(stagedResume.name);
      setExistingResumeKey(result.resumeKey);
      setStagedResume(null);
      setLastSavedSnapshot(JSON.stringify(form));
      setResumeStatus({ text: "Resume uploaded.", tone: "success" });
      if (result.completion.isComplete && !completedFired.current) {
        completedFired.current = true;
        trackProfileCompleted();
      }
    } else {
      setResumeStatus({
        text: result.error ?? "Could not save your resume.",
        tone: "error",
      });
    }
    setSavingResume(false);
  };

  // Open the stored resume in a new tab via an authenticated download.
  const handleViewResume = async (): Promise<void> => {
    if (!existingResumeKey) return;
    setViewingResume(true);
    setResumeStatus(null);
    const { blob, error } = await downloadResume(existingResumeKey);
    if (blob) {
      const objectUrl = URL.createObjectURL(blob);
      window.open(objectUrl, "_blank", "noopener,noreferrer");
      // Keep the object URL alive long enough for the new tab to load it.
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } else {
      setResumeStatus({
        text: error ?? "Could not open your resume.",
        tone: "error",
      });
    }
    setViewingResume(false);
  };

  // Feature 07 entry point — inert until extraction logic lands.
  const handleExtract = (): void => {
    setResumeStatus({
      text: "Resume extraction is coming in the next update.",
      tone: "info",
    });
  };

  const { percent, missing } = computeCompletion(form);

  const errors = {
    fullName: showErrors && !form.fullName.trim() ? "Full name is required." : undefined,
    phone: showErrors && !form.phone.trim() ? "Phone number is required." : undefined,
    location: showErrors && !form.location.trim() ? "Location is required." : undefined,
    linkedinUrl:
      showErrors && !form.linkedinUrl.trim() ? "LinkedIn URL is required." : undefined,
    currentTitle:
      showErrors && !form.currentTitle.trim() ? "Job title is required." : undefined,
    skills: showErrors && form.skills.length === 0 ? "Add at least one skill." : undefined,
    workExperience:
      showErrors &&
      !form.workExperience.some((r) => r.company.trim() && r.title.trim())
        ? "Add at least one role with a company and job title."
        : undefined,
    education:
      showErrors && !isEducationComplete(form.education)
        ? "Add your degree, field of study, institution, and graduation year."
        : undefined,
  };

  const stagedFileName = stagedResume?.name ?? null;
  const hasStoredResume = Boolean(existingResumeKey);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <AuthSpinner label="Loading your profile…" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {isDirty ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-error/30 bg-error/10 px-5 py-4 sm:flex-row sm:items-center">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-error">
            <CircleAlert className="h-5 w-5" aria-hidden="true" />
            You have unsaved changes.
          </p>
          <Button
            variant="primary"
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      ) : null}

      {missing.length > 0 ? (
        <CompletionIndicator percent={percent} missing={missing} />
      ) : null}

      <ConnectedAccounts />

      <ResumeUpload
        onFileSelected={(file) => {
          setStagedResume(file);
          setResumeStatus(null);
        }}
        stagedFileName={stagedFileName}
        hasStoredResume={hasStoredResume}
        savedFileName={savedFileName}
        onSaveResume={() => void handleSaveResume()}
        savingResume={savingResume}
        onViewResume={() => void handleViewResume()}
        viewingResume={viewingResume}
        onExtract={handleExtract}
        status={resumeStatus}
      />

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
                error={errors.fullName}
              />
              <Field
                label="Email"
                type="email"
                value={form.email}
                onChange={(value) => set("email", value)}
                disabled
              />
              <PhoneField
                label="Phone Number"
                value={form.phone}
                onChange={(value) => set("phone", value)}
                error={errors.phone}
              />
              <Field
                label="Location"
                value={form.location}
                onChange={(value) => set("location", value)}
                placeholder="City, Country"
                error={errors.location}
              />
              <Field
                label="LinkedIn URL"
                value={form.linkedinUrl}
                onChange={(value) => set("linkedinUrl", value)}
                placeholder="https://www.linkedin.com/in/username"
                error={errors.linkedinUrl}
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
                options={WORK_AUTHORIZATION_OPTIONS}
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
              error={errors.currentTitle}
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
              onAdd={addSkill}
              onRemove={removeSkill}
              placeholder="Add a skill"
              error={errors.skills}
            />
            <MultiSelect
              label="Industries Worked In (Optional)"
              options={INDUSTRIES}
              selected={form.industries}
              onChange={(next) => set("industries", next)}
              placeholder="Select an industry"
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
                  onClick={() => {
                    setEditingRole(null);
                    setModalOpen(true);
                  }}
                  icon={<Plus className="h-4 w-4" aria-hidden="true" />}
                >
                  Add role
                </Button>
              ) : null}
            </div>
            {form.workExperience.length === 0 ? (
              <p className="text-sm text-text-muted">
                No roles added yet. Use “Add role” to add up to {MAX_ROLES}.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {form.workExperience.map((role) => (
                  <WorkExperienceCard
                    key={role.id}
                    role={role}
                    deleting={saving}
                    onEdit={() => {
                      setEditingRole(role);
                      setModalOpen(true);
                    }}
                    onDelete={() => void deleteRole(role.id)}
                  />
                ))}
              </div>
            )}
            {errors.workExperience ? (
              <p role="alert" className="text-xs text-error">
                {errors.workExperience}
              </p>
            ) : null}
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
              <Combobox
                label="Institution Name"
                value={form.education.institution}
                onChange={(value) => setEducation({ institution: value })}
                options={US_UNIVERSITIES}
                placeholder="Search universities…"
                allowOther
                otherHelperText="For a university outside the U.S., enter it manually."
              />
              <Field
                label="Graduation Year"
                value={form.education.graduationYear}
                onChange={(value) => setEducation({ graduationYear: value })}
                placeholder="YYYY"
              />
            </div>
            {errors.education ? (
              <p role="alert" className="text-xs text-error">
                {errors.education}
              </p>
            ) : null}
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

      <div className="flex flex-col gap-2">
        <Button
          variant="primary"
          size="block"
          fullWidth
          type="button"
          onClick={() => void handleSave()}
          disabled={saving || !isDirty}
        >
          {saving ? "Saving…" : isDirty ? "Save Profile" : "Saved"}
        </Button>
        {profileStatus ? (
          <p
            role={profileStatus.tone === "error" ? "alert" : "status"}
            className={`text-center text-sm ${
              profileStatus.tone === "error"
                ? "text-error"
                : profileStatus.tone === "success"
                  ? "text-success"
                  : "text-text-secondary"
            }`}
          >
            {profileStatus.text}
          </p>
        ) : null}
      </div>

      {modalOpen ? (
        <WorkExperienceModal
          initial={editingRole}
          onClose={() => setModalOpen(false)}
          onSave={upsertRole}
        />
      ) : null}
    </div>
  );
}
