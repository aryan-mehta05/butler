import type { JSX, ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

type Props = {
  title: string;
  onClose: () => void;
  onSave: () => void;
  canSave: boolean;
  saveLabel: string;
  invalidHint: string;
  children: ReactNode;
};

// Generic add/edit modal shell for a repeated entry. Wraps the shared Modal at
// the wide size and owns the Cancel/Save footer + the "why can't I save" hint.
export function EntryModal({
  title,
  onClose,
  onSave,
  canSave,
  saveLabel,
  invalidHint,
  children,
}: Props): JSX.Element {
  return (
    <Modal open onClose={onClose} size="lg" title={title}>
      <div className="flex flex-col gap-5">
        {children}
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="button"
            onClick={onSave}
            disabled={!canSave}
          >
            {saveLabel}
          </Button>
        </div>
        {!canSave ? (
          <p className="text-right text-xs text-text-muted">{invalidHint}</p>
        ) : null}
      </div>
    </Modal>
  );
}
