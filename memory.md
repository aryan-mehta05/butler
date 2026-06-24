# Memory — Features 07 + 07b (AI Profile Extraction + Projects/Leadership/Multi-Education)

Last updated: 2026-06-24

## What was built

**Feature 07 — AI Profile Extraction from Resume** (user-verified working):
- `lib/openai.ts` — shared OpenAI client (`openai`, `GPT_MODEL = "gpt-4o"`), server-only. OpenAI **direct** (architecture mandate), `OPENAI_API_KEY` already in `.env.local`. NOT the InsForge/OpenRouter boilerplate.
- `lib/resume-extractor.ts` (server-only, `import "server-only"`) — `extractProfileFromPdf(buffer)`: pdf-parse v2 → text → GPT-4o (`json_object`, temp 0.3, `max_tokens` now **4000**) → server-side coerced/validated `ExtractedProfile`.
- `app/api/resume/extract/route.ts` — `runtime = "nodejs"`, stateless: FormData PDF bytes in → JSON out. Hardened (PDF-only, ≤5MB, text truncated 15k, bounded tokens).
- `lib/profile.ts` — added `extractProfileFromResume({file,key})` (client → FormData POST), `mergeExtractedProfile`, `isProfileEmpty`, `EXTRACTABLE_KEYS`, `extractedKeys`.
- `components/profile/ResumeExtractReview.tsx` — per-field review modal (`Modal size="lg"`), current→extracted diff with accept toggles.
- Wired `ResumeUpload` Extract button (enabled on stored OR freshly-staged resume; `extracting` state) + `ProfileForm` handleExtract/review/re-extract-confirm.
- Refinements: bullets preserved verbatim (no summarizing); review modal widened (`Modal` gained `size` prop md/lg); re-extract idempotency confirm modal; all skills extracted (no cap); skills+industries pills now accent-toned (`border-accent/30 bg-accent-muted text-accent`).

**Feature 07b — Projects, Leadership & Multi-Entry Education** (user-verified working):
- **DB migrated** (`run-raw-sql`): `profiles.education` jsonb object → **array** (existing row wrapped, `id`+`highlights` added, default `'{}'`→`'[]'`); new `projects jsonb NOT NULL DEFAULT '[]'` + `leadership jsonb NOT NULL DEFAULT '[]'`.
- `types/index.ts` — `Education` gained `id`+`highlights`; new `Project {id,name,technologies,link,bullets}` + `Leadership {id,organization,role,startDate,endDate,current,responsibilities}`; `ProfileFormState.education` is now `Education[]` + added `projects`/`leadership`; `Extracted*` mirrors.
- `lib/profile.ts` — `emptyEducation/emptyProject/emptyLeadership`, normalizers, fromRow/toRow, completion (education `.some(complete)`; projects/leadership optional), `isProfileEmpty`, merge (caps + ids), caps `MAX_EDUCATION=3, MAX_PROJECTS=4, MAX_LEADERSHIP=3`.
- `lib/resume-extractor.ts` — prompt + coercion extended for education-array + projects + leadership.
- **Generic entry UI** (new): `EntrySection.tsx` + `EntryCard.tsx` + `EntryModal.tsx`; form bodies `RoleFields.tsx` (work + leadership), `ProjectFields.tsx`, `EducationFields.tsx`. **Deleted** old `WorkExperienceItem/Card/Modal`. `ProfileForm` now renders four `EntrySection` blocks (Work · Education · Projects · Leadership).

All verified `tsc` + `eslint` + `next build` clean. pdf-parse text path smoke-tested in Node. User confirmed live behavior works.

## Decisions made

- **PDF bytes go client→server via FormData** (not server-side Storage read). Re-confirmed `@insforge/sdk@1.4.0` has **no public access-token getter** (only `setAccessToken` setter + private `TokenManager`), so a tokenless route can't read the private bucket; staged-unsaved files aren't in Storage anyway. Route is stateless.
- **Extract route is unauthenticated** (client-session; `AuthGuard` is client-only). Safe for *data* (processes only bytes the caller already holds, reads no stored data) but an open *cost* surface — mitigated by input caps. **Route auth deferred to the Phase-3 server-cookie migration** (same spike as agent routes 10/13 + LinkedIn token storage).
- **OpenAI GPT-4o direct** per architecture.md/library-docs.md, not InsForge/OpenRouter.
- **Empty profile → populate directly; non-empty → per-field review modal** (chosen over single overwrite-confirm). Merge is non-destructive: un-accepted/un-extracted fields never blanked. Extraction never saves — form goes dirty, user saves manually.
- **Pulled forward to 07b** (vs Phase 8): projects, leadership/volunteering, education-as-array — because resume-gen 08 needs structured multi-point data to toggle. Shapes mirror work experience. Caps: work/edu/leadership 3, projects 4.
- **Entry delete is now LOCAL for every section** (dirty banner + Save Profile persist) — work-experience delete no longer persists immediately. Done for consistency across the four sections.
- **GUARDRAIL (saved to auto-memory `agents-read-profile-broadly`):** resume-gen 08, matcher 10, research 13 must serialize the WHOLE profile into GPT prompts (one shared serializer), not cherry-pick columns — so future profile fields flow through with no rework. User called this "extremely important."
- **Deferred to Phase 8:** professional summary field (single `text`, no multi-entry shape), the profile-page IA/clutter restructure (`/profile` overview + `/profile/edit` accordion), multi-profile, multi-resume.

## Problems solved

- **pdf-parse is v2.4.5, NOT classic v1.** v1's `import pdf from "pdf-parse"; pdf(buffer)` callable + the `lib/pdf-parse.js` debug-import workaround are WRONG here. v2 is a class: `new PDFParse({ data: Uint8Array }).getText()` → `{ text }`, then `destroy()`. Needs `serverExternalPackages: ["pdf-parse","pdfjs-dist"]` in `next.config.ts` + Node runtime. Removed the v1 `@types/pdf-parse` stub (conflicts; v2 ships its own types).
- **GPT JSON truncation:** preserving all bullets + projects + leadership + all skills blew past `max_tokens: 800` (cut JSON → parse failure). Raised to **4000**.
- **Education migration:** existing jsonb object wrapped to array (`jsonb_build_array(education || {id, highlights})`) so the one dev row wasn't lost.

## Current state

- `/profile` fully works end to end and is **user-verified**: upload resume → Extract → empty profile auto-fills / non-empty opens per-field review → review/save. All four repeated sections (work, education[array], projects, leadership) add/edit/delete + Save. Resume preview (06c) still works. Build green.
- Still **client-session** auth — no `lib/insforge-server.ts` / Server Actions / `proxy.ts`. `/dashboard` + `/find-jobs` still `ComingSoon`.
- Inert/placeholder: **Generate Resume from Profile** (feature 08), **Connect LinkedIn** (Phase 6).
- Features 07 + 07b **not yet committed** — user commits manually.

## Next session starts with

**Feature 08 — Resume PDF Generation from Profile.** POST `/api/resume/generate`: read profile, GPT-4o writes resume content, `@react-pdf/renderer` `renderToBuffer()` → single-page PDF → upload to Storage `{user_id}/resume.pdf` → update `resume_pdf_url`. Add deps `@react-pdf/renderer`. **Apply the guardrail:** serialize the WHOLE profile into the prompt (build one shared profile→prompt serializer reused by 10/13). **UX direction:** reuse the feature-07 review-modal pattern as a **section toggle** (pick which entries/sections go into the resume) and verify everything **fits one page** when all toggles are on. `@react-pdf/renderer` is server-only, `app/api/resume/` routes only. Note: storage upload has no upsert → `remove()` then `upload()` (same as 06).

## Open questions

- **Extract route auth** — still open (unauthenticated cost surface). Closes with the Phase-3 server-cookie migration (also needed for agent routes 10/13 + LinkedIn tokens Phase 6).
- **Professional summary field** — deferred to Phase 8 but 08 may want it; decide during 08 whether to add the `text` column early.
- **Pop-up blockers for resume preview** (06c carryover) — `window.open` after `await`; verify across browsers.
- **Blue resume link label after reload** shows generic text (filename not persisted) — resolves with future `resumes` table.
- **Dropzone keyboard a11y** (hidden file input not focusable) — open since the 05 review.
- **`trackProfileCompleted(userId)` server stub** in `lib/posthog-server.ts` is dead (event fires client-side) — keep/remove undecided.
- Pre-06b saved `work_authorization` values won't match the new US option set — re-pick (dev-only).
