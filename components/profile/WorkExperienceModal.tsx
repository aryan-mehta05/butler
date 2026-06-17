"use client";

import { useState, type JSX } from "react";
import { WorkExperienceItem } from "@/components/profile/WorkExperienceItem";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { emptyRole } from "@/lib/profile";
import type { WorkExperience } from "@/types";

type Props = {
  initial: WorkExperience | null;
  onClose: () => void;
  onSave: (role: WorkExperience) => void;
};

// Mounted only while open (see ProfileForm), so the draft initializes fresh
// from `initial` each time — no reset effect needed.
export function WorkExperienceModal({
  initial,
  onClose,
  onSave,
}: Props): JSX.Element {
  const [draft, setDraft] = useState<WorkExperience>(() => initial ?? emptyRole());

  const canSave = Boolean(draft.company.trim() && draft.title.trim());

  return (
    <Modal open onClose={onClose} title={initial ? "Edit role" : "Add role"}>
      <div className="flex flex-col gap-5">
        <WorkExperienceItem value={draft} onChange={setDraft} />
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="button"
            onClick={() => onSave(draft)}
            disabled={!canSave}
          >
            Save role
          </Button>
        </div>
        {!canSave ? (
          <p className="text-right text-xs text-text-muted">
            Company name and job title are required.
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
