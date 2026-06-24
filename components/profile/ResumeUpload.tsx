"use client";

import { useState, type DragEvent, type JSX } from "react";
import {
  CloudUpload,
  ExternalLink,
  FileText,
  Pencil,
  Save,
  Sparkles,
} from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export type ResumeStatus = {
  text: string;
  // idempotent + error messages render red; success is green; info is neutral.
  tone: "info" | "success" | "error";
};

const STATUS_TONE: Record<ResumeStatus["tone"], string> = {
  info: "text-text-secondary",
  success: "text-success",
  error: "text-error",
};

type Props = {
  // The staged file is owned by the parent (ProfileForm) and uploaded on save.
  onFileSelected: (file: File | null) => void;
  // Name of the file staged this session, or null when nothing is staged.
  stagedFileName: string | null;
  // Whether a resume is already persisted in storage for this user.
  hasStoredResume: boolean;
  // Original filename if a resume was saved this session (lost across reloads).
  savedFileName: string | null;
  // Persist the staged resume immediately (decoupled from Save Profile).
  onSaveResume: () => void;
  savingResume: boolean;
  // Open the stored resume in a new tab (authenticated download → object URL).
  onViewResume: () => void;
  viewingResume: boolean;
  // Extract profile fields from the resume (staged file or stored resume).
  onExtract: () => void;
  extracting: boolean;
  // Generate a fresh resume PDF from the profile (opens the review modal).
  onGenerate: () => void;
  generating: boolean;
  // Whether the profile has enough content to generate from.
  canGenerate: boolean;
  // Whether a generated resume is already saved, + open it in a new tab.
  hasGeneratedResume: boolean;
  onViewGenerated: () => void;
  viewingGenerated: boolean;
  // Reopen the generate/edit modal on the existing generated resume (08c).
  onEditGenerated: () => void;
  editingGenerated: boolean;
  // Parent-owned status line (save / view errors, auto-dismissed).
  status: ResumeStatus | null;
};

export function ResumeUpload({
  onFileSelected,
  stagedFileName,
  hasStoredResume,
  savedFileName,
  onSaveResume,
  savingResume,
  onViewResume,
  viewingResume,
  onExtract,
  extracting,
  onGenerate,
  generating,
  canGenerate,
  hasGeneratedResume,
  onViewGenerated,
  viewingGenerated,
  onEditGenerated,
  editingGenerated,
  status,
}: Props): JSX.Element {
  // Extraction works on a freshly-staged file or an already-saved resume.
  const canExtract = Boolean(stagedFileName) || hasStoredResume;
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const acceptFile = (file: File | undefined): void => {
    if (!file) return;
    if (file.type !== "application/pdf") {
      setFileError("Please choose a PDF file.");
      onFileSelected(null);
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setFileError("That file is over 5MB. Please choose a smaller PDF.");
      onFileSelected(null);
      return;
    }
    setFileError(null);
    onFileSelected(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setIsDragging(false);
    acceptFile(event.dataTransfer.files[0]);
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-text-primary">Resume</h2>
        <p className="text-sm text-text-secondary">
          Upload an existing resume to auto-fill the profile, or generate a new
          tailored one from your details below.
        </p>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
          isDragging
            ? "border-accent bg-accent-muted"
            : "border-border bg-surface-secondary"
        }`}
      >
        <CloudUpload className="h-7 w-7 text-accent" aria-hidden="true" />
        <div className="flex flex-col items-center gap-1">
          {stagedFileName ? (
            // Staged but not uploaded yet — shown plainly (not yet viewable).
            <p className="text-sm font-medium text-text-primary">
              {stagedFileName}
            </p>
          ) : hasStoredResume ? (
            // Saved — render the resume as a blue, clickable link to preview it.
            <button
              type="button"
              onClick={onViewResume}
              disabled={viewingResume}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-info-dark hover:underline disabled:opacity-60"
            >
              {viewingResume
                ? "Opening…"
                : (savedFileName ?? "View your uploaded resume (PDF)")}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <p className="text-sm font-medium text-text-primary">
              Upload your resume (PDF)
            </p>
          )}
          <p className="text-xs text-text-muted">
            PDF formatting only. Maximum file size 5MB.
          </p>
        </div>
        <label className={`cursor-pointer ${buttonClasses("secondary", "md")}`}>
          Select Resume
          <input
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(event) => acceptFile(event.target.files?.[0])}
          />
        </label>
        {fileError ? (
          <p role="alert" className="text-xs text-error">
            {fileError}
          </p>
        ) : null}
      </div>

      {/* Save the staged resume — only while it is unsaved. */}
      {stagedFileName ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            type="button"
            onClick={onSaveResume}
            disabled={savingResume}
            icon={<Save className="h-4 w-4" aria-hidden="true" />}
          >
            {savingResume ? "Saving…" : "Save resume"}
          </Button>
          <span className="text-xs text-text-muted">
            This resume isn’t saved yet.
          </span>
        </div>
      ) : null}

      {status ? (
        <p
          role={status.tone === "success" ? "status" : "alert"}
          className={`text-sm ${STATUS_TONE[status.tone]}`}
        >
          {status.text}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <p className="text-center text-sm text-text-secondary">
          Use your uploaded resume to auto-fill your profile, or generate a
          fresh, tailored resume from the details below.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="secondary"
            type="button"
            fullWidth
            onClick={onExtract}
            disabled={!canExtract || extracting}
            icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
          >
            {extracting ? "Extracting…" : "Extract Profile from Resume"}
          </Button>
          <Button
            variant="primary"
            type="button"
            fullWidth
            onClick={onGenerate}
            disabled={!canGenerate || generating}
            icon={<FileText className="h-4 w-4" aria-hidden="true" />}
          >
            {generating ? "Generating…" : "Generate Resume from Profile"}
          </Button>
        </div>
        {hasGeneratedResume ? (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={onViewGenerated}
              disabled={viewingGenerated}
              className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-info-dark hover:underline disabled:opacity-60"
            >
              {viewingGenerated ? "Opening…" : "View your generated resume (PDF)"}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </button>
            <Button
              variant="secondary"
              size="sm"
              type="button"
              onClick={onEditGenerated}
              disabled={editingGenerated}
              icon={<Pencil className="h-4 w-4" aria-hidden="true" />}
            >
              {editingGenerated ? "Opening…" : "Edit"}
            </Button>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
