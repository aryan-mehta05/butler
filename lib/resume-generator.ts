import { insforge } from "@/lib/insforge-client";
import type { Density } from "@/lib/resume-pdf";
import type { ProfileFormState, ResumeContent } from "@/types";

export type { Density };

// Client boundary for resume generation (feature 08). Under client-session auth
// the API routes can't read/write Storage or the DB (no server-readable token,
// RLS needs auth.uid()), so — exactly like resume extraction — the browser
// drives it: ask the route for draft content, ask the route to render the PDF
// bytes, then upload + persist the key here under the live session. Mirrors the
// extractProfileFromResume convention in lib/profile.ts.

const RESUME_BUCKET = "resumes";
// The canonical generated-resume key — the latest "replace" generation always
// lands here. Kept-both versions get a distinct timestamped key so they survive.
const GENERATED_PATH = (userId: string): string =>
  `${userId}/generated-resume.pdf`;
const GENERATED_VERSION_PATH = (userId: string): string =>
  `${userId}/generated-resume-${Date.now()}.pdf`;

export type DraftResumeResult = {
  data: ResumeContent | null;
  error: string | null;
};

// Ask the route to draft editable resume content from the whole profile.
// `rewrite` toggles light-polish (false) vs rewrite-for-impact (true) bullets.
export async function requestResumeDraft(
  profile: ProfileFormState,
  rewrite: boolean,
): Promise<DraftResumeResult> {
  try {
    const response = await fetch("/api/resume/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile, rewrite }),
    });
    // The route returns { data, error } on both success and handled failures.
    const json = (await response.json()) as DraftResumeResult;
    return json;
  } catch (err: unknown) {
    console.error("[lib/resume-generator/draft]", err);
    return {
      data: null,
      error: "Could not draft your resume. Please try again.",
    };
  }
}

export type GenerateResult = {
  blob: Blob | null;
  // Actual page count of the rendered PDF (drives the single-page badge).
  pages: number | null;
  // Density actually used (auto-fit may have stepped it down to fit one page).
  density: Density | null;
  error: string | null;
};

// Ask the route to render resume content into a PDF, returned as raw bytes (the
// route can't upload them itself — see file header). Used for both the in-modal
// preview (display only) and finalize (display + upload). `autoFit` tells the
// route to step the density down until it fits one page. No GPT call here.
export async function generateResumePdf(
  content: ResumeContent,
  opts: { density?: Density; autoFit?: boolean } = {},
): Promise<GenerateResult> {
  try {
    const response = await fetch("/api/resume/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content,
        density: opts.density,
        autoFit: opts.autoFit ?? false,
      }),
    });
    if (!response.ok) {
      const json = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      return {
        blob: null,
        pages: null,
        density: null,
        error: json?.error ?? "Could not generate your resume. Please try again.",
      };
    }
    const data = await response.blob();
    const pagesHeader = response.headers.get("X-Resume-Pages");
    const pages = pagesHeader ? Number.parseInt(pagesHeader, 10) : null;
    const density = (response.headers.get("X-Resume-Density") as Density) || null;
    return {
      blob: new Blob([data], { type: "application/pdf" }),
      pages: pages != null && !Number.isNaN(pages) ? pages : null,
      density,
      error: null,
    };
  } catch (err: unknown) {
    console.error("[lib/resume-generator/generate]", err);
    return {
      blob: null,
      pages: null,
      density: null,
      error: "Could not generate your resume. Please try again.",
    };
  }
}

export type UploadGeneratedOptions = {
  // The previously-stored generated-resume key being replaced/superseded (null
  // on the very first generation).
  previousKey?: string | null;
  // Keep the previous generated PDF in storage (08c "keep both"): the new PDF
  // lands on a distinct timestamped key and the old file is left in place
  // (orphaned until Phase 8/9 multi-resume CRUD). Default false = replace.
  keepPrevious?: boolean;
};

// Upload the generated PDF (preserving the uploaded original) and persist both
// its key and the editable content on the profile, so "Edit generated resume"
// can reopen it later. Remove-then-upload because the SDK has no upsert and
// same-key uploads auto-rename (mirrors saveProfile in lib/profile).
//
// "Replace" (default) overwrites the canonical key and removes any prior key.
// "Keep both" writes to a fresh timestamped key and leaves the previous file —
// either way `generated_resume_url` points at this newest one, so the profile
// link always opens the latest.
export async function uploadGeneratedResume(
  userId: string,
  blob: Blob,
  content: ResumeContent,
  { previousKey = null, keepPrevious = false }: UploadGeneratedOptions = {},
): Promise<{ key: string | null; error: string | null }> {
  const path = keepPrevious
    ? GENERATED_VERSION_PATH(userId)
    : GENERATED_PATH(userId);
  try {
    const bucket = insforge.storage.from(RESUME_BUCKET);
    await bucket.remove(path);
    const { data, error } = await bucket.upload(path, blob);
    if (error || !data) {
      console.error("[lib/resume-generator/upload]", error);
      return { key: null, error: "Could not save your generated resume." };
    }

    const { error: dbError } = await insforge.database
      .from("profiles")
      .update({ generated_resume_url: path, generated_resume_content: content })
      .eq("id", userId);
    if (dbError) {
      console.error("[lib/resume-generator/persist]", dbError);
      return { key: null, error: "Could not save your generated resume." };
    }

    // Drop the superseded file only when replacing — and never the one we just
    // wrote (the keys match on a same-key replace, where the upload overwrote it).
    if (!keepPrevious && previousKey && previousKey !== path) {
      await bucket.remove(previousKey);
    }

    return { key: path, error: null };
  } catch (err: unknown) {
    console.error("[lib/resume-generator/upload]", err);
    return { key: null, error: "Could not save your generated resume." };
  }
}
