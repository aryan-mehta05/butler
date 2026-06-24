"use client";

import { useEffect, useState, type JSX } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Minimize2,
  Plus,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { inputClass, labelClass } from "@/components/ui/styles";
import type {
  ResumeContent,
  ResumeSkillSuggestion,
} from "@/types";
import {
  generateResumePdf,
  type Density,
  type DraftResumeResult,
} from "@/lib/resume-generator";

// ── Editable draft state ─────────────────────────────────────────────────────
// We transform the incoming ResumeContent into an editable "form" shape (raw
// text for skills/bullets so typing is smooth), edit it here, and transform it
// back to a clean ResumeContent on Generate. Deterministic fields (name,
// contacts, dates, locations, links) are display-only — only phrasing is edited.

type EditEntry = {
  id: string;
  include: boolean;
  org: string;
  title: string;
  location: string;
  dateRange: string;
  bulletsText: string;
};

type EditProject = {
  id: string;
  include: boolean;
  name: string;
  link: string;
  technologies: string;
  bulletsText: string;
};

type EditEdu = {
  id: string;
  include: boolean;
  institution: string;
  degreeField: string;
  location: string;
  dateRange: string;
  courseworkText: string;
};

type EditState = {
  header: ResumeContent["header"];
  summary: string;
  categories: { label: string; itemsText: string }[];
  suggestions: ResumeSkillSuggestion[];
  experience: EditEntry[];
  projects: EditProject[];
  leadership: EditEntry[];
  education: EditEdu[];
};

function splitComma(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of text.split(",").map((p) => p.trim())) {
    if (part && !seen.has(part.toLowerCase())) {
      seen.add(part.toLowerCase());
      out.push(part);
    }
  }
  return out;
}

function splitLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

// Seed editable state from a draft. When `prev` is supplied (a rewrite re-draft),
// include flags are carried over by entry id so the user keeps their selection.
function seed(content: ResumeContent, prev?: EditState): EditState {
  const incl = <T extends { id: string; include: boolean }>(
    id: string,
    list: T[] | undefined,
    fallback: boolean,
  ): boolean => list?.find((e) => e.id === id)?.include ?? fallback;

  return {
    header: content.header,
    summary: content.summary,
    categories: content.skills.map((c) => ({
      label: c.label,
      itemsText: c.items.join(", "),
    })),
    suggestions: content.skillSuggestions,
    experience: content.experience.map((e) => ({
      id: e.id,
      include: incl(e.id, prev?.experience, e.include),
      org: e.org,
      title: e.title,
      location: e.location,
      dateRange: e.dateRange,
      bulletsText: e.bullets.join("\n"),
    })),
    projects: content.projects.map((p) => ({
      id: p.id,
      include: incl(p.id, prev?.projects, p.include),
      name: p.name,
      link: p.link,
      technologies: p.technologies,
      bulletsText: p.bullets.join("\n"),
    })),
    leadership: content.leadership.map((l) => ({
      id: l.id,
      include: incl(l.id, prev?.leadership, l.include),
      org: l.org,
      title: l.title,
      location: l.location,
      dateRange: l.dateRange,
      bulletsText: l.bullets.join("\n"),
    })),
    education: content.education.map((e) => ({
      id: e.id,
      include: incl(e.id, prev?.education, e.include),
      institution: e.institution,
      degreeField: e.degreeField,
      location: e.location,
      dateRange: e.dateRange,
      courseworkText: e.coursework.join(", "),
    })),
  };
}

// Editable state → clean ResumeContent (drop empty bullets/skills, trim).
function toContent(state: EditState): ResumeContent {
  return {
    header: state.header,
    summary: state.summary.trim(),
    skills: state.categories
      .map((c) => ({ label: c.label.trim(), items: splitComma(c.itemsText) }))
      .filter((c) => c.label && c.items.length > 0),
    skillSuggestions: state.suggestions,
    experience: state.experience.map((e) => ({
      id: e.id,
      include: e.include,
      org: e.org,
      title: e.title,
      location: e.location,
      dateRange: e.dateRange,
      bullets: splitLines(e.bulletsText),
    })),
    projects: state.projects.map((p) => ({
      id: p.id,
      include: p.include,
      name: p.name,
      link: p.link,
      technologies: p.technologies,
      bullets: splitLines(p.bulletsText),
    })),
    leadership: state.leadership.map((l) => ({
      id: l.id,
      include: l.include,
      org: l.org,
      title: l.title,
      location: l.location,
      dateRange: l.dateRange,
      bullets: splitLines(l.bulletsText),
    })),
    education: state.education.map((e) => ({
      id: e.id,
      include: e.include,
      institution: e.institution,
      degreeField: e.degreeField,
      location: e.location,
      dateRange: e.dateRange,
      coursework: splitComma(e.courseworkText),
    })),
  };
}

// Density labels for the preview badge / auto-fit feedback.
const DENSITY_LABEL: Record<Density, string> = {
  normal: "Standard",
  compact: "Compact",
  ultra: "Ultra-compact",
};

type Props = {
  content: ResumeContent;
  // Re-run the draft with the given rewrite setting (calls the draft route).
  redraft: (rewrite: boolean) => Promise<DraftResumeResult>;
  onCancel: () => void;
  // Render + upload + preview the final content at the chosen density (parent
  // owns the work).
  onGenerate: (content: ResumeContent, density: Density) => void;
  generating: boolean;
  // Header label — "Generate resume" (fresh draft) or "Edit resume" (08c, when
  // reopened on an already-generated resume).
  title?: string;
};

export function ResumeGenerateModal({
  content,
  redraft,
  onCancel,
  onGenerate,
  generating,
  title = "Generate resume",
}: Props): JSX.Element {
  const [state, setState] = useState<EditState>(() => seed(content));
  const [rewrite, setRewrite] = useState<boolean>(false);
  const [rewriting, setRewriting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Live preview (08b): density the resume is rendered at, the rendered PDF, its
  // page count, and whether the preview reflects the latest edits.
  const [density, setDensity] = useState<Density>("normal");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewPages, setPreviewPages] = useState<number | null>(null);
  const [previewing, setPreviewing] = useState<boolean>(false);
  const [previewStale, setPreviewStale] = useState<boolean>(true);
  const [previewError, setPreviewError] = useState<string | null>(null);

  // Every edit funnels through patch (or the two raw setState handlers below),
  // which also marks the preview stale — so the badge prompts a refresh.
  const patch = (partial: Partial<EditState>): void => {
    setState((prev) => ({ ...prev, ...partial }));
    setPreviewStale(true);
  };

  const handleRewriteToggle = async (next: boolean): Promise<void> => {
    setRewriting(true);
    setError(null);
    const { data, error: err } = await redraft(next);
    if (data) {
      setState((prev) => seed(data, prev));
      setRewrite(next);
      setPreviewStale(true);
    } else {
      setError(err ?? "Could not rewrite. Please try again.");
    }
    setRewriting(false);
  };

  // Apply a skill suggestion: "add" appends to the first category (creating one
  // if needed); "remove" strips the skill from every category. Then drop it.
  const applySuggestion = (index: number): void => {
    setState((prev) => {
      const s = prev.suggestions[index];
      if (!s) return prev;
      let categories = prev.categories;
      if (s.type === "add") {
        if (categories.length === 0) {
          categories = [{ label: "Skills", itemsText: s.skill }];
        } else {
          categories = categories.map((c, i) =>
            i === 0
              ? { ...c, itemsText: [c.itemsText, s.skill].filter(Boolean).join(", ") }
              : c,
          );
        }
      } else {
        const target = s.skill.toLowerCase();
        categories = categories.map((c) => ({
          ...c,
          itemsText: splitComma(c.itemsText)
            .filter((item) => item.toLowerCase() !== target)
            .join(", "),
        }));
      }
      return {
        ...prev,
        categories,
        suggestions: prev.suggestions.filter((_, i) => i !== index),
      };
    });
    setPreviewStale(true);
  };

  const dismissSuggestion = (index: number): void =>
    patch({ suggestions: state.suggestions.filter((_, i) => i !== index) });

  // Free the object URL when it's replaced or the modal unmounts.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Render the current edited content to a PDF for preview. autoFit lets the
  // route step the density down until it fits one page. No GPT call — cheap.
  const renderPreview = async (autoFit: boolean): Promise<void> => {
    setPreviewing(true);
    setPreviewError(null);
    const result = await generateResumePdf(
      toContent(state),
      autoFit ? { autoFit: true } : { density },
    );
    if (result.blob) {
      setPreviewUrl(URL.createObjectURL(result.blob));
      setPreviewPages(result.pages);
      if (result.density) setDensity(result.density);
      setPreviewStale(false);
    } else {
      setPreviewError(result.error ?? "Could not render the preview.");
    }
    setPreviewing(false);
  };

  const busy = generating || rewriting || previewing;
  const showBadge = Boolean(previewUrl) && !previewStale && previewPages != null;

  return (
    <Modal open onClose={onCancel} size="2xl" title={title}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-text-secondary">
            Edit the content, choose what to include, and preview the result.
            Nothing is saved until you generate.
          </p>
          <label className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-text-primary">
            <input
              type="checkbox"
              checked={rewrite}
              disabled={busy}
              onChange={(e) => void handleRewriteToggle(e.target.checked)}
              className="h-4 w-4 accent-accent"
            />
            <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
            {rewriting ? "Rewriting…" : "Rewrite bullets for impact"}
          </label>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* LEFT: editable content */}
          <div className="flex max-h-[60vh] flex-col gap-6 overflow-y-auto pr-1">
          {/* Summary */}
          <section className="flex flex-col gap-2">
            <span className={labelClass}>Professional Summary</span>
            <textarea
              value={state.summary}
              onChange={(e) => patch({ summary: e.target.value })}
              rows={3}
              className={`${inputClass} resize-y`}
            />
          </section>

          {/* Skills */}
          <section className="flex flex-col gap-3">
            <span className={labelClass}>Technical Skills</span>
            {state.categories.map((cat, i) => (
              <div
                key={i}
                className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,9rem)_1fr]"
              >
                <input
                  value={cat.label}
                  onChange={(e) =>
                    patch({
                      categories: state.categories.map((c, j) =>
                        j === i ? { ...c, label: e.target.value } : c,
                      ),
                    })
                  }
                  placeholder="Category"
                  className={`${inputClass} font-medium`}
                />
                <input
                  value={cat.itemsText}
                  onChange={(e) =>
                    patch({
                      categories: state.categories.map((c, j) =>
                        j === i ? { ...c, itemsText: e.target.value } : c,
                      ),
                    })
                  }
                  placeholder="Comma-separated skills"
                  className={inputClass}
                />
              </div>
            ))}

            {state.suggestions.length > 0 ? (
              <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface-secondary p-3">
                <span className="text-xs font-medium text-text-secondary">
                  Suggestions
                </span>
                {state.suggestions.map((s, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
                        s.type === "add"
                          ? "bg-accent-muted text-accent"
                          : "bg-error/10 text-error"
                      }`}
                    >
                      {s.type === "add" ? "Add" : "Remove"}
                    </span>
                    <p className="min-w-0 flex-1 text-sm text-text-secondary">
                      <span className="font-medium text-text-primary">
                        {s.skill}
                      </span>{" "}
                      — {s.reason}
                    </p>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => applySuggestion(i)}
                        aria-label={`Apply: ${s.type} ${s.skill}`}
                        className="rounded-md p-1 text-accent transition-colors hover:bg-accent-muted"
                      >
                        {s.type === "add" ? (
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissSuggestion(i)}
                        aria-label={`Dismiss suggestion: ${s.skill}`}
                        className="rounded-md p-1 text-text-muted transition-colors hover:text-text-primary"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          {/* Experience + Leadership share the role-entry editor */}
          <EntryEditor
            title="Work Experience"
            entries={state.experience}
            onChange={(experience) => patch({ experience })}
          />
          <ProjectEditor
            entries={state.projects}
            onChange={(projects) => patch({ projects })}
          />
          <EntryEditor
            title="Leadership & Volunteering"
            entries={state.leadership}
            onChange={(leadership) => patch({ leadership })}
          />
          <EduEditor
            entries={state.education}
            onChange={(education) => patch({ education })}
          />
          </div>

          {/* RIGHT: live preview */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {showBadge ? (
                previewPages === 1 ? (
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-success">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Fits one page
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-warning">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    {previewPages} pages — trim or use Fit to one page
                  </span>
                )
              ) : (
                <span className="text-sm text-text-muted">
                  {previewUrl ? "Edited — refresh the preview" : "No preview yet"}
                </span>
              )}
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => void renderPreview(false)}
                  disabled={busy}
                  icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
                >
                  {previewing ? "Rendering…" : previewUrl ? "Refresh" : "Preview"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => void renderPreview(true)}
                  disabled={busy}
                  icon={<Minimize2 className="h-4 w-4" aria-hidden="true" />}
                >
                  Fit to one page
                </Button>
              </div>
            </div>

            <div className="overflow-hidden rounded-lg border border-border bg-surface-secondary">
              {previewUrl ? (
                <iframe
                  src={previewUrl}
                  title="Resume preview"
                  className="h-[60vh] w-full"
                />
              ) : (
                <div className="flex h-[60vh] items-center justify-center px-6 text-center text-sm text-text-muted">
                  Click “Preview” to render your resume and check that it fits on
                  one page.
                </div>
              )}
            </div>

            {previewError ? (
              <p role="alert" className="text-sm text-error">
                {previewError}
              </p>
            ) : null}
          </div>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <span className="text-xs text-text-muted">
            Layout: {DENSITY_LABEL[density]}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" type="button" onClick={onCancel}>
              Cancel
            </Button>
            <Button
              variant="primary"
              type="button"
              onClick={() => onGenerate(toContent(state), density)}
              disabled={busy}
            >
              {generating ? "Generating…" : "Generate PDF"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// ── Section editors ──────────────────────────────────────────────────────────

function EntryEditor({
  title,
  entries,
  onChange,
}: {
  title: string;
  entries: EditEntry[];
  onChange: (next: EditEntry[]) => void;
}): JSX.Element | null {
  if (entries.length === 0) return null;
  const patch = (id: string, partial: Partial<EditEntry>): void =>
    onChange(entries.map((e) => (e.id === id ? { ...e, ...partial } : e)));

  return (
    <section className="flex flex-col gap-3">
      <span className={labelClass}>{title}</span>
      <div className="flex flex-col divide-y divide-border">
        {entries.map((e) => (
          <div key={e.id} className="flex items-start gap-3 py-3">
            <input
              type="checkbox"
              checked={e.include}
              onChange={(ev) => patch(e.id, { include: ev.target.checked })}
              className="mt-1 h-4 w-4 accent-accent"
              aria-label={`Include ${e.org || e.title}`}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-sm font-medium text-text-primary">
                  {[e.title, e.org].filter(Boolean).join(" · ") || "Entry"}
                </span>
                {e.dateRange ? (
                  <span className="text-xs text-text-muted">{e.dateRange}</span>
                ) : null}
              </div>
              <textarea
                value={e.bulletsText}
                onChange={(ev) => patch(e.id, { bulletsText: ev.target.value })}
                rows={3}
                placeholder="One bullet per line."
                className={`${inputClass} resize-y ${e.include ? "" : "opacity-60"}`}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ProjectEditor({
  entries,
  onChange,
}: {
  entries: EditProject[];
  onChange: (next: EditProject[]) => void;
}): JSX.Element | null {
  if (entries.length === 0) return null;
  const patch = (id: string, partial: Partial<EditProject>): void =>
    onChange(entries.map((e) => (e.id === id ? { ...e, ...partial } : e)));

  return (
    <section className="flex flex-col gap-3">
      <span className={labelClass}>Projects</span>
      <div className="flex flex-col divide-y divide-border">
        {entries.map((p) => (
          <div key={p.id} className="flex items-start gap-3 py-3">
            <input
              type="checkbox"
              checked={p.include}
              onChange={(ev) => patch(p.id, { include: ev.target.checked })}
              className="mt-1 h-4 w-4 accent-accent"
              aria-label={`Include ${p.name}`}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-sm font-medium text-text-primary">
                  {p.name || "Project"}
                </span>
                {p.technologies ? (
                  <span className="text-xs text-text-muted">
                    {p.technologies}
                  </span>
                ) : null}
              </div>
              <textarea
                value={p.bulletsText}
                onChange={(ev) => patch(p.id, { bulletsText: ev.target.value })}
                rows={3}
                placeholder="One bullet per line."
                className={`${inputClass} resize-y ${p.include ? "" : "opacity-60"}`}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function EduEditor({
  entries,
  onChange,
}: {
  entries: EditEdu[];
  onChange: (next: EditEdu[]) => void;
}): JSX.Element | null {
  if (entries.length === 0) return null;
  const patch = (id: string, partial: Partial<EditEdu>): void =>
    onChange(entries.map((e) => (e.id === id ? { ...e, ...partial } : e)));

  return (
    <section className="flex flex-col gap-3">
      <span className={labelClass}>Education</span>
      <div className="flex flex-col divide-y divide-border">
        {entries.map((e) => (
          <div key={e.id} className="flex items-start gap-3 py-3">
            <input
              type="checkbox"
              checked={e.include}
              onChange={(ev) => patch(e.id, { include: ev.target.checked })}
              className="mt-1 h-4 w-4 accent-accent"
              aria-label={`Include ${e.institution}`}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-sm font-medium text-text-primary">
                  {[e.degreeField, e.institution].filter(Boolean).join(" · ") ||
                    "Education"}
                </span>
                {e.dateRange ? (
                  <span className="text-xs text-text-muted">{e.dateRange}</span>
                ) : null}
              </div>
              <textarea
                value={e.courseworkText}
                onChange={(ev) =>
                  patch(e.id, { courseworkText: ev.target.value })
                }
                rows={2}
                placeholder="Comma-separated coursework / honors (optional)."
                className={`${inputClass} resize-y ${e.include ? "" : "opacity-60"}`}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
