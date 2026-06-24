"use client";

import { useState, type JSX, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { EntryCard } from "@/components/profile/EntryCard";
import { EntryModal } from "@/components/profile/EntryModal";
import { Button } from "@/components/ui/Button";

export type CardContent = {
  title: string;
  subtitle?: string;
  meta?: string;
};

type Props<T extends { id: string }> = {
  // Section heading, e.g. "Work Experience".
  title: string;
  // Singular noun used in the add button + modal titles + aria, e.g. "role".
  noun: string;
  items: T[];
  max: number;
  // Local update — add/edit/delete all flow through here (parent holds state;
  // the dirty banner + Save Profile persist). Never saves on its own.
  onChange: (next: T[]) => void;
  emptyHint: string;
  error?: string;
  // Dims cards + disables actions while a save is in flight.
  busy?: boolean;
  makeEmpty: () => T;
  canSave: (draft: T) => boolean;
  invalidHint: string;
  // Maps an item to its card display text.
  card: (item: T) => CardContent;
  // Renders the controlled form body inside the add/edit modal.
  renderForm: (draft: T, setDraft: (next: T) => void) => ReactNode;
};

// Generic repeated-entry section: a heading + "Add" button, a list of cards,
// and an add/edit modal. Used for work experience, education, projects, and
// leadership so all four behave and look identical.
export function EntrySection<T extends { id: string }>({
  title,
  noun,
  items,
  max,
  onChange,
  emptyHint,
  error,
  busy = false,
  makeEmpty,
  canSave,
  invalidHint,
  card,
  renderForm,
}: Props<T>): JSX.Element {
  const [draft, setDraft] = useState<T | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const startAdd = (): void => {
    setEditingId(null);
    setDraft(makeEmpty());
  };
  const startEdit = (item: T): void => {
    setEditingId(item.id);
    setDraft(item);
  };
  const close = (): void => {
    setDraft(null);
    setEditingId(null);
  };
  const save = (): void => {
    if (!draft) return;
    const exists = editingId !== null && items.some((i) => i.id === editingId);
    onChange(
      exists
        ? items.map((i) => (i.id === editingId ? draft : i))
        : [...items, draft],
    );
    close();
  };
  const remove = (id: string): void => onChange(items.filter((i) => i.id !== id));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
        {items.length < max ? (
          <Button
            variant="link"
            type="button"
            onClick={startAdd}
            icon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Add {noun}
          </Button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-text-muted">{emptyHint}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item) => {
            const content = card(item);
            return (
              <EntryCard
                key={item.id}
                title={content.title}
                subtitle={content.subtitle}
                meta={content.meta}
                deleting={busy}
                editLabel={`Edit ${noun}`}
                deleteLabel={`Delete ${noun}`}
                onEdit={() => startEdit(item)}
                onDelete={() => remove(item.id)}
              />
            );
          })}
        </div>
      )}

      {error ? (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      ) : null}

      {draft ? (
        <EntryModal
          title={editingId ? `Edit ${noun}` : `Add ${noun}`}
          onClose={close}
          onSave={save}
          canSave={canSave(draft)}
          saveLabel={`Save ${noun}`}
          invalidHint={invalidHint}
        >
          {renderForm(draft, setDraft)}
        </EntryModal>
      ) : null}
    </div>
  );
}
