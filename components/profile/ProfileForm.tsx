"use client";

import { useEffect, useRef, useState, type JSX } from "react";
import { CircleAlert } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AuthSpinner } from "@/components/auth/AuthSpinner";
import { CompletionIndicator } from "@/components/profile/CompletionIndicator";
import { ConnectedAccounts } from "@/components/profile/ConnectedAccounts";
import { ResumeUpload, type ResumeStatus } from "@/components/profile/ResumeUpload";
import { ResumeExtractReview } from "@/components/profile/ResumeExtractReview";
import { ResumeGenerateModal } from "@/components/profile/ResumeGenerateModal";
import { EntrySection } from "@/components/profile/EntrySection";
import { RoleFields } from "@/components/profile/RoleFields";
import { ProjectFields } from "@/components/profile/ProjectFields";
import { EducationFields } from "@/components/profile/EducationFields";
import { Field } from "@/components/profile/Field";
import { PhoneField } from "@/components/profile/PhoneField";
import { SelectField } from "@/components/profile/SelectField";
import { TagInput } from "@/components/profile/TagInput";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { MultiSelect } from "@/components/ui/MultiSelect";
import { trackProfileCompleted } from "@/lib/analytics";
import { degreeLabel, formatDateRange } from "@/lib/format-dates";
import {
  generateResumePdf,
  requestResumeDraft,
  uploadGeneratedResume,
  type Density,
} from "@/lib/resume-generator";
import {
  EXPERIENCE_OPTIONS,
  INDUSTRIES,
  REMOTE_OPTIONS,
  WORK_AUTHORIZATION_OPTIONS,
} from "@/lib/options";
import {
  MAX_EDUCATION,
  MAX_LEADERSHIP,
  MAX_PROJECTS,
  MAX_ROLES,
  type ExtractableKey,
  computeCompletion,
  downloadResume,
  emptyEducation,
  emptyLeadership,
  emptyProfile,
  emptyProject,
  emptyRole,
  extractProfileFromResume,
  extractedKeys,
  isProfileEmpty,
  loadProfile,
  mergeExtractedProfile,
  saveProfile,
} from "@/lib/profile";
import type {
  Education,
  ExtractedProfile,
  Leadership,
  Project,
  ProfileFormState,
  ResumeContent,
  WorkExperience,
} from "@/types";

function isEducationEntryComplete(entry: Education): boolean {
  return Boolean(
    entry.degree &&
      entry.field.trim() &&
      entry.institution.trim() &&
      entry.graduationYear.trim(),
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
  const [extracting, setExtracting] = useState<boolean>(false);
  // Whether a resume has already been extracted this session — guards a costly
  // accidental re-extract behind a confirmation.
  const [hasExtracted, setHasExtracted] = useState<boolean>(false);
  const [confirmReExtract, setConfirmReExtract] = useState<boolean>(false);
  // Extracted profile awaiting per-field review (non-empty profiles only).
  const [extractReview, setExtractReview] = useState<ExtractedProfile | null>(null);
  const [resumeStatus, setResumeStatus] = useState<ResumeStatus | null>(null);
  // Original filename of a resume saved this session (lost across reloads).
  const [savedFileName, setSavedFileName] = useState<string | null>(null);
  // Snapshot of the last-persisted form, for the "no changes to save" guard.
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState<string | null>(null);
  const completedFired = useRef<boolean>(false);

  // Resume generation (feature 08): fetch an editable draft → review/edit modal
  // → render PDF + upload. `draft` open = modal visible.
  const [draftLoading, setDraftLoading] = useState<boolean>(false);
  const [draft, setDraft] = useState<ResumeContent | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState<boolean>(false);
  const [generatedResumeKey, setGeneratedResumeKey] = useState<string | null>(null);
  // The content behind the stored generated resume — lets "Edit" reopen it
  // exactly, with no fresh GPT draft (08c).
  const [generatedResumeContent, setGeneratedResumeContent] =
    useState<ResumeContent | null>(null);
  // Whether the modal was opened to edit an existing resume (drives its title).
  const [editingExisting, setEditingExisting] = useState<boolean>(false);
  // A finalized resume awaiting the keep-both-vs-replace choice (08c) — only
  // asked when a generated resume already exists.
  const [pendingGenerate, setPendingGenerate] = useState<{
    content: ResumeContent;
    density: Density;
  } | null>(null);
  const [viewingGenerated, setViewingGenerated] = useState<boolean>(false);

  useEffect(() => {
    if (!user) return;
    let active = true;

    loadProfile(user.id, user.email ?? "").then((result) => {
      if (!active) return;
      const next = result.form ?? emptyProfile(user.email ?? "");
      setForm(next);
      setExistingResumeKey(result.resumeKey);
      setGeneratedResumeKey(result.generatedResumeKey);
      setGeneratedResumeContent(result.generatedResumeContent);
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

  // Guard the (costly) extraction behind a confirmation once it's already run.
  const handleExtract = (): void => {
    if (extracting) return;
    if (hasExtracted) {
      setConfirmReExtract(true);
      return;
    }
    void runExtraction();
  };

  // Read the resume (staged file or stored PDF), structure it with GPT-4o, then
  // either populate an empty profile directly or open the per-field review.
  const runExtraction = async (): Promise<void> => {
    if (!stagedResume && !existingResumeKey) return;
    setConfirmReExtract(false);
    setExtracting(true);
    setResumeStatus(null);

    const { data, error } = await extractProfileFromResume({
      file: stagedResume,
      key: existingResumeKey,
    });

    if (!data) {
      setResumeStatus({
        text: error ?? "Could not extract your resume.",
        tone: "error",
      });
      setExtracting(false);
      return;
    }

    const keys = extractedKeys(data);
    if (keys.length === 0) {
      setResumeStatus({
        text: "We couldn’t find profile details in this resume.",
        tone: "info",
      });
      setExtracting(false);
      return;
    }

    // A resume was successfully read — re-runs now ask for confirmation first.
    setHasExtracted(true);

    if (isProfileEmpty(form)) {
      // Nothing to overwrite — populate the form directly, no review needed.
      setForm(mergeExtractedProfile(form, data, keys));
      setResumeStatus({
        text: "Profile filled from your resume. Review and save.",
        tone: "success",
      });
    } else {
      // Existing data — let the user pick which fields to overwrite.
      setExtractReview(data);
    }
    setExtracting(false);
  };

  // Apply the fields the user accepted in the review modal, then close it.
  const handleApplyExtract = (acceptedKeys: ExtractableKey[]): void => {
    if (extractReview && acceptedKeys.length > 0) {
      setForm(mergeExtractedProfile(form, extractReview, acceptedKeys));
      setResumeStatus({
        text: "Profile updated from your resume. Review and save.",
        tone: "success",
      });
    }
    setExtractReview(null);
  };

  // Fetch an editable draft from the current (in-memory) profile, then open the
  // review modal. Uses the live form so unsaved edits flow into the resume.
  const fetchDraftAndOpen = async (): Promise<void> => {
    if (!user || draftLoading) return;
    if (isProfileEmpty(form)) {
      setResumeStatus({
        text: "Add some profile details before generating a resume.",
        tone: "error",
      });
      return;
    }
    setDraftLoading(true);
    setResumeStatus(null);
    const { data, error } = await requestResumeDraft(form, false);
    if (data) {
      setDraft(data);
    } else {
      setResumeStatus({
        text: error ?? "Could not draft your resume.",
        tone: "error",
      });
    }
    setDraftLoading(false);
  };

  // "Generate Resume from Profile" — always a fresh GPT draft from the profile.
  const handleGenerate = (): void => {
    setEditingExisting(false);
    void fetchDraftAndOpen();
  };

  // "Edit" next to the generated-resume link (08c) — reopen the modal on the
  // exact content that produced it (no GPT call). Legacy rows that predate the
  // stored content fall back to a fresh draft from the profile.
  const handleEditGenerated = (): void => {
    if (!user || draftLoading) return;
    setEditingExisting(true);
    if (generatedResumeContent) {
      setResumeStatus(null);
      setDraft(generatedResumeContent);
      return;
    }
    void fetchDraftAndOpen();
  };

  // From the modal's "Generate PDF": if a generated resume already exists, ask
  // whether to replace it or keep both first; otherwise finalize straight away.
  const handleGeneratePdf = (content: ResumeContent, density: Density): void => {
    if (!user) return;
    if (generatedResumeKey) {
      setPendingGenerate({ content, density });
      return;
    }
    void finalizeGenerate(content, density, false);
  };

  // Render the final edited content to a PDF, upload it (preserving the uploaded
  // original), open it in a new tab, and close the modal. `keepPrevious` keeps
  // the prior generated PDF in storage; either way the link opens the latest.
  const finalizeGenerate = async (
    content: ResumeContent,
    density: Density,
    keepPrevious: boolean,
  ): Promise<void> => {
    if (!user) return;
    const hadPrevious = Boolean(generatedResumeKey);
    setPendingGenerate(null);
    setGeneratingPdf(true);
    setResumeStatus(null);
    const { blob, error } = await generateResumePdf(content, { density });
    if (!blob) {
      setResumeStatus({ text: error ?? "Could not generate your resume.", tone: "error" });
      setGeneratingPdf(false);
      return;
    }
    const { key, error: uploadError } = await uploadGeneratedResume(
      user.id,
      blob,
      content,
      { previousKey: generatedResumeKey, keepPrevious },
    );
    if (key) {
      setGeneratedResumeKey(key);
      setGeneratedResumeContent(content);
      const objectUrl = URL.createObjectURL(blob);
      window.open(objectUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      setDraft(null);
      setResumeStatus({
        text: !hadPrevious
          ? "Resume generated."
          : keepPrevious
            ? "Resume updated — previous version kept."
            : "Resume updated.",
        tone: "success",
      });
    } else {
      setResumeStatus({
        text: uploadError ?? "Could not save your generated resume.",
        tone: "error",
      });
    }
    setGeneratingPdf(false);
  };

  // Open the saved generated resume in a new tab (authenticated download).
  const handleViewGenerated = async (): Promise<void> => {
    if (!generatedResumeKey) return;
    setViewingGenerated(true);
    setResumeStatus(null);
    const { blob, error } = await downloadResume(generatedResumeKey);
    if (blob) {
      const objectUrl = URL.createObjectURL(blob);
      window.open(objectUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } else {
      setResumeStatus({
        text: error ?? "Could not open your generated resume.",
        tone: "error",
      });
    }
    setViewingGenerated(false);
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
      showErrors && !form.education.some(isEducationEntryComplete)
        ? "Add at least one entry with degree, field of study, institution, and graduation year."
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
        extracting={extracting}
        onGenerate={handleGenerate}
        generating={draftLoading && !editingExisting}
        canGenerate={!isProfileEmpty(form)}
        hasGeneratedResume={Boolean(generatedResumeKey)}
        onViewGenerated={() => void handleViewGenerated()}
        viewingGenerated={viewingGenerated}
        onEditGenerated={handleEditGenerated}
        editingGenerated={draftLoading && editingExisting}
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
            <EntrySection<WorkExperience>
              title="Work Experience"
              noun="role"
              items={form.workExperience}
              max={MAX_ROLES}
              onChange={(next) => set("workExperience", next)}
              busy={saving}
              emptyHint={`No roles added yet. Add up to ${MAX_ROLES}.`}
              error={errors.workExperience}
              makeEmpty={emptyRole}
              canSave={(d) => Boolean(d.company.trim() && d.title.trim())}
              invalidHint="Company name and job title are required."
              card={(r) => ({
                title: r.title || "Untitled role",
                subtitle: r.company || undefined,
                meta: formatDateRange(r),
              })}
              renderForm={(draft, setDraft) => (
                <RoleFields
                  value={draft}
                  onChange={setDraft}
                  primaryKey="company"
                  primaryLabel="Company Name"
                  primaryPlaceholder="E.g. Vercel"
                  secondaryKey="title"
                  secondaryLabel="Job Title"
                  secondaryPlaceholder="E.g. Frontend Engineer"
                  bulletsLabel="Key Responsibilities"
                  bulletsPlaceholder="Describe your impact, ownership, and notable results in this role."
                  currentLabel="Currently working here"
                />
              )}
            />
          </div>

          <div className="flex flex-col gap-4 py-8">
            <EntrySection<Education>
              title="Education"
              noun="education"
              items={form.education}
              max={MAX_EDUCATION}
              onChange={(next) => set("education", next)}
              busy={saving}
              emptyHint={`No education added yet. Add up to ${MAX_EDUCATION}.`}
              error={errors.education}
              makeEmpty={emptyEducation}
              canSave={(d) =>
                Boolean(
                  d.field.trim() && d.institution.trim() && d.graduationYear.trim(),
                )
              }
              invalidHint="Field of study, institution, and graduation year are required."
              card={(e) => ({
                title:
                  [degreeLabel(e.degree), e.field].filter(Boolean).join(", ") ||
                  "Education",
                subtitle: e.institution || undefined,
                meta: e.graduationYear || undefined,
              })}
              renderForm={(draft, setDraft) => (
                <EducationFields value={draft} onChange={setDraft} />
              )}
            />
          </div>

          <div className="flex flex-col gap-4 py-8">
            <EntrySection<Project>
              title="Projects (Optional)"
              noun="project"
              items={form.projects}
              max={MAX_PROJECTS}
              onChange={(next) => set("projects", next)}
              busy={saving}
              emptyHint={`No projects added yet. Add up to ${MAX_PROJECTS}.`}
              makeEmpty={emptyProject}
              canSave={(d) => Boolean(d.name.trim())}
              invalidHint="A project name is required."
              card={(p) => ({
                title: p.name || "Untitled project",
                subtitle: p.technologies || undefined,
                meta: p.link || undefined,
              })}
              renderForm={(draft, setDraft) => (
                <ProjectFields value={draft} onChange={setDraft} />
              )}
            />
          </div>

          <div className="flex flex-col gap-4 py-8">
            <EntrySection<Leadership>
              title="Leadership & Volunteering (Optional)"
              noun="entry"
              items={form.leadership}
              max={MAX_LEADERSHIP}
              onChange={(next) => set("leadership", next)}
              busy={saving}
              emptyHint={`No entries added yet. Add up to ${MAX_LEADERSHIP}.`}
              makeEmpty={emptyLeadership}
              canSave={(d) => Boolean(d.organization.trim() && d.role.trim())}
              invalidHint="Organization and role are required."
              card={(l) => ({
                title: l.role || "Untitled",
                subtitle: l.organization || undefined,
                meta: formatDateRange(l),
              })}
              renderForm={(draft, setDraft) => (
                <RoleFields
                  value={draft}
                  onChange={setDraft}
                  primaryKey="organization"
                  primaryLabel="Organization"
                  primaryPlaceholder="E.g. Habitat for Humanity"
                  secondaryKey="role"
                  secondaryLabel="Role"
                  secondaryPlaceholder="E.g. Volunteer Lead"
                  bulletsLabel="Key Contributions"
                  bulletsPlaceholder="Describe what you led, organized, or contributed."
                  currentLabel="Currently active"
                />
              )}
            />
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

      {extractReview ? (
        <ResumeExtractReview
          current={form}
          extracted={extractReview}
          onCancel={() => setExtractReview(null)}
          onConfirm={handleApplyExtract}
        />
      ) : null}

      {draft ? (
        <ResumeGenerateModal
          content={draft}
          title={editingExisting ? "Edit resume" : "Generate resume"}
          redraft={(rewrite) => requestResumeDraft(form, rewrite)}
          onCancel={() => setDraft(null)}
          onGenerate={handleGeneratePdf}
          generating={generatingPdf}
        />
      ) : null}

      {pendingGenerate ? (
        <Modal
          open
          onClose={() => setPendingGenerate(null)}
          title="Save your edited resume"
        >
          <div className="flex flex-col gap-5">
            <p className="text-sm text-text-secondary">
              You already have a generated resume. Replace it with this updated
              version, or keep both?
            </p>
            <div className="flex flex-col gap-2">
              <Button
                variant="primary"
                type="button"
                disabled={generatingPdf}
                onClick={() =>
                  void finalizeGenerate(
                    pendingGenerate.content,
                    pendingGenerate.density,
                    false,
                  )
                }
              >
                {generatingPdf ? "Saving…" : "Replace previous resume"}
              </Button>
              <Button
                variant="secondary"
                type="button"
                disabled={generatingPdf}
                onClick={() =>
                  void finalizeGenerate(
                    pendingGenerate.content,
                    pendingGenerate.density,
                    true,
                  )
                }
              >
                Keep both
              </Button>
            </div>
            <p className="text-xs text-text-muted">
              Either way, the link on this page opens your latest resume.
              Managing multiple resumes is coming in a later phase.
            </p>
          </div>
        </Modal>
      ) : null}

      {confirmReExtract ? (
        <Modal
          open
          onClose={() => setConfirmReExtract(false)}
          title="Extract again?"
        >
          <div className="flex flex-col gap-5">
            <p className="text-sm text-text-secondary">
              You’ve already extracted details from your resume. Extracting
              again will re-read it and
              {isProfileEmpty(form)
                ? " refill your profile fields."
                : " let you re-pick which fields to overwrite."}{" "}
              Any edits you’ve made since may be replaced.
            </p>
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setConfirmReExtract(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                type="button"
                onClick={() => void runExtraction()}
              >
                Extract again
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
