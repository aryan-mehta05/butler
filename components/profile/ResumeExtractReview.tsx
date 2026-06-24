"use client";

import { useState, type JSX } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  DEGREE_OPTIONS,
  EXPERIENCE_OPTIONS,
  REMOTE_OPTIONS,
  WORK_AUTHORIZATION_OPTIONS,
} from "@/lib/options";
import {
  type ExtractableKey,
  extractedKeys,
} from "@/lib/profile";
import type {
  Education,
  ExtractedEducation,
  ExtractedLeadership,
  ExtractedProfile,
  ExtractedProject,
  ExtractedRole,
  Leadership,
  Project,
  ProfileFormState,
  SelectOption,
  WorkExperience,
} from "@/types";

const FIELD_LABELS: Record<ExtractableKey, string> = {
  fullName: "Full Name",
  phone: "Phone",
  location: "Location",
  linkedinUrl: "LinkedIn URL",
  portfolioUrl: "Portfolio / GitHub",
  workAuthorization: "Work Authorization",
  currentTitle: "Current/Recent Job Title",
  experienceLevel: "Experience Level",
  yearsExperience: "Years of Experience",
  skills: "Skills",
  industries: "Industries",
  workExperience: "Work Experience",
  education: "Education",
  projects: "Projects",
  leadership: "Leadership & Volunteering",
  jobTitlesSeeking: "Job Titles Seeking",
  remotePreference: "Remote Preference",
  salaryExpectation: "Salary Expectation",
  preferredLocations: "Preferred Locations",
};

const ENUM_OPTIONS: Partial<Record<ExtractableKey, SelectOption[]>> = {
  workAuthorization: WORK_AUTHORIZATION_OPTIONS,
  experienceLevel: EXPERIENCE_OPTIONS,
  remotePreference: REMOTE_OPTIONS,
};

function optionLabel(options: SelectOption[], value: string): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

function describeRoles(roles: (WorkExperience | ExtractedRole)[]): string {
  return roles
    .map((r) => [r.title, r.company].filter(Boolean).join(" — "))
    .filter(Boolean)
    .join("; ");
}

function describeLeadership(items: (Leadership | ExtractedLeadership)[]): string {
  return items
    .map((l) => [l.role, l.organization].filter(Boolean).join(" — "))
    .filter(Boolean)
    .join("; ");
}

function describeProjects(items: (Project | ExtractedProject)[]): string {
  return items
    .map((p) => (p.technologies ? `${p.name} (${p.technologies})` : p.name))
    .filter(Boolean)
    .join("; ");
}

function describeEducation(items: (Education | ExtractedEducation)[]): string {
  return items
    .map((e) => {
      const degree = e.degree ? optionLabel(DEGREE_OPTIONS, e.degree) : "";
      const head = [degree, e.field].filter(Boolean).join(", ");
      const tail = [e.institution, e.graduationYear].filter(Boolean).join(" ");
      return [head, tail].filter(Boolean).join(" — ");
    })
    .filter(Boolean)
    .join("; ");
}

// Human-readable rendering for either source (current form value or extracted
// value) — both share field names, so one formatter covers both columns.
function describe(
  key: ExtractableKey,
  source: ProfileFormState | ExtractedProfile,
): string {
  const value = (source as Record<string, unknown>)[key];
  if (value === undefined || value === null) return "";
  if (key === "workExperience") {
    return describeRoles((value as (WorkExperience | ExtractedRole)[]) ?? []);
  }
  if (key === "leadership") {
    return describeLeadership((value as (Leadership | ExtractedLeadership)[]) ?? []);
  }
  if (key === "projects") {
    return describeProjects((value as (Project | ExtractedProject)[]) ?? []);
  }
  if (key === "education") {
    return describeEducation((value as (Education | ExtractedEducation)[]) ?? []);
  }
  const enumOptions = ENUM_OPTIONS[key];
  if (enumOptions && typeof value === "string") {
    return optionLabel(enumOptions, value);
  }
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

type Props = {
  current: ProfileFormState;
  extracted: ExtractedProfile;
  onCancel: () => void;
  onConfirm: (acceptedKeys: ExtractableKey[]) => void;
};

export function ResumeExtractReview({
  current,
  extracted,
  onCancel,
  onConfirm,
}: Props): JSX.Element {
  const keys = extractedKeys(extracted);
  // Default to accepting everything the resume yielded; the user opts fields out.
  const [accepted, setAccepted] = useState<Set<ExtractableKey>>(
    () => new Set(keys),
  );

  const toggle = (key: ExtractableKey): void =>
    setAccepted((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const allSelected = accepted.size === keys.length;
  const setAll = (on: boolean): void =>
    setAccepted(on ? new Set(keys) : new Set());

  return (
    <Modal open onClose={onCancel} size="lg" title="Review extracted details">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-text-secondary">
            Choose which fields to overwrite with details from your resume.
            Nothing is saved until you save your profile.
          </p>
          <button
            type="button"
            onClick={() => setAll(!allSelected)}
            className="shrink-0 text-sm font-medium text-accent hover:opacity-80"
          >
            {allSelected ? "Clear all" : "Select all"}
          </button>
        </div>

        <ul className="flex max-h-[50vh] flex-col divide-y divide-border overflow-y-auto">
          {keys.map((key) => {
            const before = describe(key, current);
            const after = describe(key, extracted);
            const isAccepted = accepted.has(key);
            return (
              <li key={key} className="py-3">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isAccepted}
                    onChange={() => toggle(key)}
                    className="mt-1 h-4 w-4 accent-accent"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-sm font-medium text-text-primary">
                      {FIELD_LABELS[key]}
                    </span>
                    <div className="flex flex-col gap-1 text-sm sm:flex-row sm:items-start sm:gap-2">
                      {before ? (
                        <span className="text-text-muted line-clamp-2 sm:flex-1">
                          {before}
                        </span>
                      ) : (
                        <span className="text-text-muted italic sm:flex-1">
                          Empty
                        </span>
                      )}
                      <ArrowRight
                        className="hidden h-4 w-4 shrink-0 text-text-muted sm:mt-0.5 sm:block"
                        aria-hidden="true"
                      />
                      <span
                        className={`sm:flex-1 ${
                          isAccepted ? "text-text-primary" : "text-text-muted"
                        }`}
                      >
                        {after}
                      </span>
                    </div>
                  </div>
                </label>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <Button variant="secondary" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="button"
            onClick={() => onConfirm([...accepted])}
            disabled={accepted.size === 0}
          >
            Apply {accepted.size > 0 ? `${accepted.size} ` : ""}
            {accepted.size === 1 ? "field" : "fields"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
