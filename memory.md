# Memory — Feature 08 complete (Resume PDF Generation) + 08c (Edit generated resume)

Last updated: 2026-06-24

> Supersedes the previous 07/07b memory. Features 07, 07b, 08, 08b are committed
> (`942e31d` covers 08). 08c (this session) is **not yet committed** — user commits
> manually. Full per-feature decision log lives in `context/progress-tracker.md`.

## Where the project is

- **Phase 2 — Profile Page is essentially complete.** `/profile` does the whole
  loop: upload resume → AI-extract → edit four repeatable sections (work,
  education[array], projects, leadership) → draft → review/edit → live preview →
  auto-fit → generate single-page PDF → **edit the generated PDF** (08c).
- **Next: feature 09 — Find Jobs Page (Full UI), start of Phase 3.**
- Auth is still **client-session** (no `proxy.ts`/Server Actions). `/dashboard`
  and `/find-jobs` are still `ComingSoon`.

## What was built THIS session (feature 08c)

Goal: let the user re-edit a just-generated resume, and widen the cramped modal.
No new deps. Files touched:

- **DB:** new column `profiles.generated_resume_content jsonb` (added live via
  `run-raw-sql`, nullable). Stores the editable `ResumeContent` behind the
  generated PDF so "Edit" reopens it with **no GPT re-draft**.
- **`components/ui/Modal.tsx`** — added `size="2xl"` (`max-w-7xl`, the app's max
  content width). `ResumeGenerateModal` switched `xl`→`2xl`.
- **`components/profile/ResumeGenerateModal.tsx`** — `size="2xl"` + optional
  `title` prop ("Generate resume" / "Edit resume"). Opens on a fresh draft OR
  stored content (same modal — user's call, no second modal).
- **`components/profile/ResumeUpload.tsx`** — **Edit** button (`Button
  variant="secondary" size="sm" icon={<Pencil/>}`) beside the generated-resume
  link, in a centered `flex flex-wrap … gap-x-4 gap-y-2` row. New props
  `onEditGenerated`, `editingGenerated`.
- **`components/profile/ProfileForm.tsx`** — new state `generatedResumeContent`,
  `editingExisting`, `pendingGenerate`. Split `handleGenerate` (fresh) vs
  `handleEditGenerated` (stored content). `handleGeneratePdf` now routes through
  a **keep-both-vs-replace confirm** when a generated resume already exists, then
  `finalizeGenerate(content, density, keepPrevious)` does the work. Loading
  spinner split across Generate vs Edit buttons via `editingExisting`.
- **`lib/profile.ts`** — `ProfileRow` + `LoadProfileResult` +
  `loadProfile` now carry `generatedResumeContent`; `toRow`'s Omit excludes both
  `generated_resume_url` AND `generated_resume_content` (generate flow owns them;
  a profile save never clobbers them).
- **`lib/resume-generator.ts`** — `uploadGeneratedResume(userId, blob, content,
  { previousKey, keepPrevious })`. Persists the content; replace overwrites the
  canonical key + removes the prior key; keep-both writes a timestamped key and
  leaves the old file.

## Decisions made (08c)

- **Edit reopens the STORED content, not a fresh GPT draft** — preserves the
  user's prior manual edits + costs no tokens (cost-consciousness has been a
  through-line). Persisted as `generated_resume_content jsonb`. Legacy rows that
  predate the column fall back to a profile draft.
- **Reused the same `ResumeGenerateModal`** (explicit user request — no new modal).
- **Keep-both vs replace asked at finalize**, only when a generated resume
  already exists. Replace → canonical `{user_id}/generated-resume.pdf`. Keep both
  → timestamped `{user_id}/generated-resume-{ts}.pdf`, old file left orphaned.
  **`generated_resume_url` always points at the newest**, so the link opens the
  latest — multi-resume CRUD (surfacing/deleting kept orphans, discoverable by
  bucket prefix) is **deferred to the Phase 8/9 site refactor** (user's call).
- **Confirm modal stacks over the generate modal** (two native `<dialog>`s in the
  top layer) so cancelling keeps the user's edits.
- **Wider modal = `2xl` (`max-w-7xl`)**, not a one-off width.
- **architecture.md doc-debt fixed** (it never had 08's columns/keys; also fixed
  the "URL" mislabel — `resume_pdf_url`/`generated_resume_url` hold KEYS).

## Carry-forward facts that still bite (from earlier features)

- **Client-session auth, no server token.** All user-scoped DB/storage runs on the
  authenticated browser client in `lib/*.ts` modules. The `/api/resume/*` routes
  (draft/generate/extract) are stateless, **unauthenticated cost surfaces** — the
  browser does all IO. Real route auth is deferred to the Phase-3 server-cookie
  migration (also needed for agent routes 10/13 + LinkedIn tokens Phase 6).
- **GUARDRAIL (memory `agents-read-profile-broadly`):** features 10 (matcher) and
  13 (research) must import `lib/serialize-profile.ts`
  (`serializeProfileForPrompt`) — serialize the WHOLE profile into GPT prompts,
  never cherry-pick columns. User called this "extremely important."
- **Storage has no upsert** → `remove()` then `upload()` everywhere.
- **Tailwind is v4** in the live codebase (AGENTS.md says 3.4 — follow the code).
- **No hardcoded hex / raw Tailwind colors** — tokens only (see `ui-tokens.md`).
- **lucide-react** for all icons; **`components/ui/`** primitives (Button/Card/
  Modal/etc.) — never re-implement inline.

## Verification status

- `tsc`, `eslint`, `next build` all clean (08c).
- The live `draft → edit → finalize → keep-both` round-trip needs a **logged-in
  eyeball** (client-session — routes can't run server-side). Same caveat as 08/08b.

## Next session starts with

**Feature 09 — Find Jobs Page (Full UI), Phase 3.** Build the page UI (mock data
ok, like feature 05 did for profile). Then 10 (Adzuna discovery) + 11 (filter/
sort/pagination). For 10/13: reuse `lib/serialize-profile.ts` (guardrail above).

## Open questions / deferred

- **Pop-up blockers** — the generated PDF auto-opens in a new tab after several
  `await`s (now one step longer in 08c via the confirm). Resume still saves +
  is reachable via the link if blocked. Offered the user a "click to open" link
  instead of auto-open; awaiting their call. (06c carryover.)
- **Route auth** for `/api/resume/*` — open until the Phase-3 server-cookie spike.
- **Professional summary field** + the `/profile` IA/clutter restructure
  (`/profile` overview + `/profile/edit`) — deferred to Phase 8.
- **Multi-resume CRUD** (kept-both orphans, delete/rename, multi-profile) — Phase
  8/9 refactor. The timestamped keys are a head start (discoverable by prefix).
- Blue resume-link label shows generic text after reload (filename not persisted)
  — resolves with a future `resumes` table. Dropzone keyboard a11y still open.
