"use client";

import { useState, type DragEvent, type JSX } from "react";
import { CloudUpload, FileText } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const MAX_SIZE_BYTES = 5 * 1024 * 1024;

type Props = {
  // The staged file is owned by the parent (ProfileForm) and uploaded on Save.
  onFileSelected: (file: File | null) => void;
  // Label to show in the dropzone: a staged file name, an existing resume, or null.
  selectedFileName: string | null;
};

export function ResumeUpload({
  onFileSelected,
  selectedFileName,
}: Props): JSX.Element {
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const acceptFile = (file: File | undefined): void => {
    if (!file) return;
    if (file.type !== "application/pdf") {
      setError("Please choose a PDF file.");
      onFileSelected(null);
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError("That file is over 5MB. Please choose a smaller PDF.");
      onFileSelected(null);
      return;
    }
    setError(null);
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
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-text-primary">
            {selectedFileName ?? "Click to upload or drag and drop"}
          </p>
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
        {error ? (
          <p role="alert" className="text-xs text-error">
            {error}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col items-start justify-between gap-3 border-t border-border pt-4 sm:flex-row sm:items-center">
        <p className="text-sm text-text-secondary">
          Need a fresh document based on the fields below?
        </p>
        <Button
          variant="primary"
          type="button"
          icon={<FileText className="h-4 w-4" aria-hidden="true" />}
        >
          Generate Resume from Profile
        </Button>
      </div>
    </Card>
  );
}
