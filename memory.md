# Memory — Feature 06c (Resume Persistence, Save UX & Preview) + carried-forward profile context

Last updated: 2026-06-23

## What was built (this session — feature 06c, before 07)

Hardened the resume flow on `/profile` before feature 07 (AI extraction) reads the uploaded resume. All client-side; `tsc`/`eslint`/`next build` clean. Files: `lib/profile.ts`, `components/profile/ResumeUpload.tsx`, `components/profile/ProfileForm.tsx`.

- **Persistence fix — store the storage KEY, not the `url`.** `saveProfile` now writes the deterministic path `{user_id}/resume.pdf` into `profiles.resume_pdf_url` (column name kept; it holds a **key**). Existence/label/preview all key off it. **Verified against live DB:** the bucket is private and the old code persisted a fragile 158-char `…/objects/{id}%2Fresume.pdf?v=<hash>` URL (unusable as a link). Migrated the one existing dev row URL→key via `run-raw-sql` (`resume_pdf_url = id || '/resume.pdf'`).
- **`downloadResume(key)`** added to `lib/profile.ts` — authenticated `storage.download()` → `new Blob([data], {type:"application/pdf"})`. `ProfileForm.handleViewResume` makes an object URL, `window.open(_,"_blank","noopener,noreferrer")`, revokes after 60s.
- **Resume card UX:** dedicated **Save resume** button (shows only while a file is staged-but-unsaved; persists immediately via the same `saveProfile` upsert the delete-role flow uses). **View affordance = the stored resume rendered as a blue clickable link** in the dropzone (`text-info-dark` + `ExternalLink`), label = session filename or "View your uploaded resume (PDF)". Empty-state placeholder = "Upload your resume (PDF)". **Extract Profile from Resume** + **Generate Resume from Profile** are equal half-width buttons (`grid grid-cols-2`, `fullWidth`) under a center-aligned prompt. Extract is **inert**, `disabled={!hasStoredResume}` — feature 07's entry point.
- **Status/messaging:** parent-owned `ResumeStatus {text,tone}`. **Idempotent + error messages are red; success green; info neutral.** All status lines **auto-dismiss after 5s** (notification-style); per-field required-field errors persist separately.
- **Unsaved-changes UX:** `ProfileForm` tracks `isDirty` (`JSON.stringify(form) !== lastSavedSnapshot || stagedResume !== null`). A red banner ("You have unsaved changes." + **Save changes** button) shows at the top whenever dirty. Bottom button states: "Saving…" / "Save Profile" (dirty) / "Saved" (clean, disabled).
- **Spelling unified** to English "resume"/"Resume" across UI + docs.
- Docs updated: `build-plan.md` (added 06c, trimmed 07's button note + feature 26 view/download), `progress-tracker.md`, `library-docs.md` (Storage: store key not url + `download()` preview pattern), `ui-rules.md` (icons), `ui-registry.md` (imprinted the patterns).

## Decisions made (load-bearing)

- **Store the storage KEY in `resume_pdf_url`** (no migration). The single-resume assumption lives in the **deterministic path** (`{user_id}/resume.pdf`), NOT the column.
- **Preview is client-side** via authenticated `download()` → object URL → new tab (private bucket: `getPublicUrl()` unusable, no `createSignedUrl` in this SDK).
- **Decision A — separate inert Extract button, NOT a rename** of "Select Resume" (selecting vs extracting are distinct; rename would break extract-from-already-saved).
- **Decision #3 — view = blue link now (Option 1).** The metadata-row + Delete + multi-resume list (Option 2) is **deferred** to future multi-resume/multi-profile work.
- **Duplicate guards are UX behavior, not a DB fix** — DB can't duplicate (single upsert on `id` + fixed path).
- Carried forward from 06/06b: auth stays **client-session**; user-scoped writes run on the **authenticated browser client** (`insforge.database.from(...)`; storage `upload` has no upsert → `remove()` then `upload()`); design source of truth = mockups + `ui-tokens.md`; icons always lucide; `components/ui/` = our primitives (not shadcn); Tailwind v4 in the live codebase (AGENTS.md says 3.4 — codebase wins).

## Problems solved

- **SDK storage reality (verified from installed `@insforge/sdk` types):** `upload()` returns `{key,bucket,url,size,uploadedAt,mimeType}`; SDK has `download(path)→Blob`, `getPublicUrl` (private→unusable), `list()`, `remove()`. No signed-URL method.
- **The original "filename disappears on save/refresh"** was NOT a DB-layer loss (the row had a value). Likely a transient upload failure during testing and/or the post-save label switching to generic text. Key-based existence makes it reliable regardless. **User confirmed working in a logged-in session, including the blue link surviving refresh.**

## Current state

- `/profile` resume flow fully functional & user-verified: upload → Save resume / Save Profile → persists key → blue "View your uploaded resume (PDF)" link opens the PDF in a new tab (survives refresh). Unsaved-changes banner + button states working. Build green. **User committing manually.**
- Inert/placeholder: **Extract Profile from Resume** (feature 07 home), **Generate Resume from Profile** (feature 08), **Connect LinkedIn** (Phase 6).
- `lib/insforge-server.ts` / Server Actions / `proxy.ts` still do NOT exist (client-session). `/dashboard`, `/find-jobs` still `ComingSoon`.

## Next session starts with

**Feature 07 — AI Profile Extraction from Resume.** Wire the existing **Extract Profile from Resume** button's `onExtract` (currently inert, in `ResumeUpload`/`ProfileForm`). `pdf-parse` extracts text **server-side** (route/edge fn — `pdf-parse` is server-only; resume uploaded client-side), GPT-4o returns JSON matching `ProfileFormState`. On an **empty** profile populate directly; on a **non-empty** profile prompt **overwrite-vs-keep**. User reviews, then saves. Add deps `pdf-parse` + `openai`. NOTE: server-side `pdf-parse` needs the PDF bytes server-side without a server session — the known client-session token gap (preview solved it client-side; extraction must too, e.g. forward the file/text from the client).

## Open questions / reminders

- **Pop-up blockers for preview:** `handleViewResume` calls `window.open()` after an `await` (download) — a strict blocker could intercept it. If hit, switch to open-blank-tab-synchronously-then-set-URL. (User's logged-in test worked, but verify across browsers.)
- **Blue link label after reload** shows generic "View your uploaded resume (PDF)" (original filename not persisted) — resolves with the future `resumes` table.
- **Future multi-resume → a `resumes` table (rows, NOT a jsonb array)**, path `{user_id}/{resume_id}.pdf`, with label/size/uploaded_at/is_primary; **multi-profile** = separate migration (profiles gains a surrogate PK; today `profiles.id = auth.users(id)`, upsert `onConflict:"id"`). Both deferred (YAGNI); neither blocked by 06c. Option-2 resume UI (metadata row + Delete) rides with this.
- **Phase-3 server-cookie migration — REVISIT (spike)** for server-side agent writes (features 10/13) + LinkedIn token storage (Phase 6/feature 18). SDK ships `@insforge/sdk/ssr`; open problem is the OAuth→our-domain token handoff. Tracked in `architecture.md` checkpoint + memory `auth-server-cookie-migration`.
- **Future phases planned:** Phase 7 — Multi-Source Job Integrations (Greenhouse/Workday/Glassdoor/JobRight; feasibility-first per source); Phase 8 — Profile Overview Page (`/profile` → read/overview, form → `/profile/edit`; needs `avatar_url` + photo upload). Feature 26 resume view/download is now partly shipped (preview done in 06c); that page just surfaces present/uploaded status.
- **Dropzone keyboard a11y** (hidden file input not keyboard-focusable) still open from the 05 review — out of 06c scope.
- **`trackProfileCompleted(userId)` server stub** in `lib/posthog-server.ts` is dead (event fires client-side) — keep/remove still undecided.
- Pre-06b saved `work_authorization` values won't match the new US option set — re-pick (dev-only).
