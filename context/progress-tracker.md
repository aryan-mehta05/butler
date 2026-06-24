# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next.

---

## Current Status

**Phase:** Phase 2 — Profile Page
**Last completed:** 07b Profile Sections — Projects, Leadership & Multi-Entry Education (education object→array; new projects + leadership jsonb sections mirroring work experience; all extracted by 07; generic EntrySection UI; tsc + eslint + build clean)
**Next:** 08 Resume PDF Generation from Profile (Phase 2) — GPT-4o + `@react-pdf/renderer` generate a base resume PDF from profile data, upload to Storage. **Read the whole profile broadly** into the prompt (guardrail — memory `agents-read-profile-broadly`); reuse the 07 review-modal pattern as a section toggle + verify single-page fit.

> ✅ **OAuth unblocked (2026-06-10):** `http://localhost:3000/auth/callback` is now in **InsForge dashboard → Auth → allowed redirect URLs**, and the admin `NEXT_PUBLIC_INSFORGE_API_KEY` was removed from `.env.local` (only the URL + anon key remain). The OAuth round-trip can now be tested locally. (Add the production callback URL when deploying.)

---

## Progress

### Phase 1 — Foundation

- [x] 01 Homepage
- [x] 02 Auth
- [x] 03 PostHog Initialization
- [x] 04 Database Schema

### Phase 2 — Profile Page

- [x] 05 Profile Page — Full UI
- [x] 06 Profile Save Logic
- [x] 06c Resume Persistence, Save UX & Preview
- [x] 07 AI Profile Extraction from Resume
- [x] 07b Profile Sections — Projects, Leadership & Multi-Entry Education
- [ ] 08 Resume PDF Generation from Profile

### Phase 3 — Find Jobs Page

- [ ] 09 Find Jobs Page — Full UI
- [ ] 10 Adzuna Job Discovery
- [ ] 11 Filter + Sort + Pagination

### Phase 4 — Job Details Page

- [ ] 12 Job Details Page — Full UI
- [ ] 13 Company Research Agent

### Phase 5 — Dashboard

- [ ] 14 Dashboard Page — Full UI
- [ ] 15 Stats Bar — Real Data
- [ ] 16 Recent Activity — Real Data
- [ ] 17 Analytics Charts — PostHog Data

---

## Decisions Made During Build

- **Auth is client-session, not SSR/middleware** (feature 02). The installed SDK is `@insforge/sdk` (the context files' `@insforge/ssr` package does not exist). OAuth uses a PKCE verifier stored in browser `sessionStorage`, so the code exchange must run in the browser; the SSR server-owned-cookie model has an undocumented gap for OAuth (refresh token never reaches our server). Route protection is a client-side `AuthGuard`, not `middleware.ts`/`proxy.ts`. `architecture.md` and `library-docs.md` were corrected to match. See memory: `insforge-sdk-auth-reality`.
- **Single `AuthProvider` for all auth state** — wraps the app in `app/layout.tsx`, calls `getCurrentUser()` once, exposes `{ status, user, signOut }` via `useAuth()`. `AuthGuard`, `Navbar`, `SignOutButton`, and the login/callback pages all consume it — removed the four redundant per-component `getCurrentUser` fetches found in review. `signOut()` lives in the provider and resets state so logout takes effect without a hard reload. (Mobile nav non-issue: responsive/mobile is out of scope per project-overview.md.)
- **Shared Navbar across home + all protected pages** — the single `components/layout/Navbar.tsx` is now an auth-aware client component (active-link highlighting via `usePathname`; right control swaps "Start for free" ↔ `SignOutButton` based on `getCurrentUser`). The `(protected)` layout renders this Navbar instead of a bespoke header, so logged-in users get consistent navigation with no duplicate nav code. Auth screens (`/login`, `/auth/callback`) stay intentionally Navbar-free (focused).
- **Post-review fixes (feature 02):** added a sign-out path (`SignOutButton` in a minimal protected-layout header) closing the session-management loop; reconciled the login card to design tokens (`rounded-2xl` card / `rounded-md` buttons) and scoped the "no gradients on cards" rule to *content* cards so the auth brand panel's gradient is compliant; added explicit return types to all feature-02 components; added `role="status"`/`role="alert"` a11y. `/find-jobs/[id]` intentionally left for feature 12.
- **Protected routes live in an `app/(protected)/` route group** with a `layout.tsx` that wraps all children in `<AuthGuard>` once (URLs unchanged: `/dashboard`, `/profile`, `/find-jobs`). Chosen over wrapping each page individually — one guard, no repetition. `architecture.md` folder structure updated to match.
- **Minimal placeholder pages** for `/dashboard`, `/profile`, `/find-jobs` use a shared `ComingSoon` component (title + "Coming in Phase X"). They exist so the post-login redirect lands somewhere real and so `AuthGuard` is demonstrable now; full UIs come in their phases. (`/find-jobs/[id]` not stubbed — created with feature 12.)
- **Login page redesigned to a two-column split card** matching the provided design (left: gradient brand panel with pill badge + headline; right: provider buttons). Established the reusable **Auth Pages** layout in `ui-rules.md` for any future auth pages. Provider icons are token-colored inline SVGs (Google → accent globe, GitHub → dark git-branch) per the design.
- **OAuth callback lives at `/auth/callback`** (architecture.md originally said `/callback`). The SDK auto-detects `insforge_code` and exchanges on init; the callback page then `getCurrentUser()` → `/dashboard`.
- **Server-side InsForge access is deferred to Phase 2** (`lib/insforge-server.ts` not created yet — scope). When built, it will use `createServerClient({ accessToken })` with the access token passed from the client.
- **After-login redirect targets `/dashboard`** per build-plan, which 404s until feature 14 — expected; auth itself is verifiable via the redirect-if-authenticated logic on `/login`.
- **Brand icons (Google/GitHub) are inline monochrome SVGs using `currentColor`** — no hardcoded hex, no new icon dependency.
- **Next.js page files use default exports** (framework requirement) — the "named exports only" rule in code-standards applies to `components/`, not `app/**/page.tsx`.
- **Homepage CTAs link to `/login`** — auth (feature 02) and the authenticated/unauthenticated redirect logic are not built yet. All "Get Started" / "Start for free" / "Find Your First Match" CTAs point to `/login` for now; revisit to add the "→ /dashboard if authenticated" branch once auth lands.
- **Font switched Geist → Inter** in `app/layout.tsx` (ui-rules requires Inter via `next/font/google` bound to `--font-sans`). Removed Geist/Geist_Mono from the create-next-app default.
- **Homepage component names** deviate slightly from `architecture.md`'s illustrative `Hero/HowItWorks/Features` list to match the delivered design's actual sections: `Hero`, `DashboardPreview`, `Features` (Manage Your Job Search), `Confidence` (Apply With More Confidence), `Testimonial`, `CtaSection`, plus shared `CtaButtons` and `FeatureList`.
- **Dark CTA buttons** use `bg-overlay-dark` (#131316) per the design, not the purple `bg-accent` from the generic button spec — the landing page's primary CTAs are dark in the design (design is source of truth).
- **Hero/CTA gradients** built with Tailwind arbitrary radial gradients referencing token CSS vars (`var(--color-accent-light)`, `var(--color-info-light)`) — no hardcoded hex, no card-background gradients (sections only).
- The three preview screenshots (`dashboard-demo`, `jobs-lists`, `agnet-log`) already include their own browser/card/terminal chrome, so they're rendered directly with a shadow rather than re-framed.
- **PostHog (feature 03):** the PostHog wizard wired init (`instrumentation-client.ts`), the reverse proxy (`next.config.ts` → `/ingest`), `identify()` (`AuthProvider`), and the auth/CTA captures. It shipped event names that weren't in `code-standards.md` — those plus new engagement events are now all **registered** in that doc's PostHog Events table (single source of truth), and the env-var drift (`NEXT_PUBLIC_POSTHOG_KEY` / `lib/posthog-client.ts`) was corrected everywhere (incl. `library-docs.md`) to the real `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` / `instrumentation-client.ts`. Engagement events (`nav_clicked`, `cta_clicked`, `homepage_section_viewed`) fire via `components/analytics/TrackSection.tsx` (IntersectionObserver, fires height-independently via bottom `rootMargin`).
- **Database schema (feature 04) — built to be steadfast across future auth changes.** All four tables (`profiles`, `agent_runs`, `jobs`, `agent_logs`) + the private `resumes` bucket created via InsForge MCP (`run-raw-sql` / `create-bucket`). Key build decisions:
  - **Identity is JWT-derived, so the schema survives the server-cookie migration untouched.** RLS keys on `auth.uid()` (= `auth.jwt()->>'sub'`). The client-session → server-owned-cookie migration in `architecture.md` only moves *where the JWT lives* (Authorization header → httpOnly cookie); it's the same token, so `auth.uid()` resolves identically and **no policy or table change is required**. The steadfast layer = tables/columns/types/FKs/CHECKs; the swappable layer = RLS policies, the `updated_at` trigger, grants, and the storage path convention — all independent objects, all created idempotently (`IF NOT EXISTS` / `DROP POLICY IF EXISTS`).
  - **FKs target `auth.users(id)` (not `profiles`)** — `architecture.md` said "References profiles" but FK'ing to `auth.users(id) ON DELETE CASCADE` decouples job/run/log inserts from profile-row existence (agent can write before the user has saved a profile). `profiles.id` also FKs `auth.users(id)`. `jobs.run_id → agent_runs ON DELETE SET NULL` (url-sourced jobs have no run); `agent_logs.run_id → agent_runs ON DELETE CASCADE`, `agent_logs.job_id → jobs ON DELETE SET NULL`. `architecture.md` schema section updated to match.
  - **RLS:** every table `ENABLE ROW LEVEL SECURITY` + **four named per-operation policies** (`*_select_own`/`_insert_own`/`_update_own`/`_delete_own`) for the `authenticated` role — `profiles` on `id = auth.uid()`, the rest on `user_id = auth.uid()`. Per-operation (not blanket) so any single rule is surgically replaceable. There is **no `service_role`** in this InsForge instance (only `anon`/`authenticated`), so server-side agent writes **must** carry the user's access token for `auth.uid()` to resolve — matches the `createServerClient({ accessToken })` model.
  - **CHECK constraints on hard invariants only:** `jobs.source ∈ (search,url)`, `agent_runs.status ∈ (running,completed,failed)`, `agent_logs.level ∈ (info,success,warning,error)`. Profile enums (`experience_level`, `remote_preference`, `cover_letter_tone`, `work_authorization`) left as free text for flexibility.
  - **`updated_at` trigger** (`set_updated_at()` BEFORE UPDATE on `profiles`); the profile row itself is created lazily by the app in feature 06 (no trigger on `auth.users`). Indexes added for documented access patterns: `(user_id, found_at DESC)` + `(user_id, match_score DESC)` on jobs, `(user_id, started_at DESC)` on agent_runs, `(user_id, created_at DESC)` on agent_logs, plus `run_id` indexes.
  - **Bucket `resumes` is private (`isPublic: false`).** The `create-bucket` tool only exposes `isPublic` true/false — there is **no** per-folder/per-user access control at the bucket layer. So "own files only" = app-enforced `{user_id}/resume.pdf` paths, not hard per-object ownership. **Consequence for feature 06:** a private bucket means resume reads need authenticated `download()`, not `getPublicUrl()` — the library-docs Storage example must be revisited then.
  - **`jobs` "tailored fields" omitted** — `build-plan.md` feature 04 mentions them but `architecture.md`'s `jobs` table lists none and resume tailoring is out of scope (`project-overview.md`). Followed `architecture.md`; they're a non-breaking `ADD COLUMN` if ever needed.
- **PostHog post-`/review` fixes:** (1) **client/server split** — `lib/analytics.ts` is client-only (posthog-js); created `lib/posthog-server.ts` (posthog-node, `flushAt:1`/`flushInterval:0`, always `shutdown()`) per build-plan, and moved the server-side product stubs (`job_found`, `profile_completed`, `company_researched`) there; only `job_search_started` stays client. (2) **single source** — routed every wizard inline `posthog.capture` (CtaButtons, SignOutButton, login, callback) through typed helpers; `identify()`/`reset()`/`captureException()` stay as direct lifecycle calls. (3) **`userId` rule reconciled** across `code-standards.md` + `library-docs.md` + `project-overview.md`: client omits it (identify attaches it), server passes it as `distinctId` + property. (4) `NEXT_PUBLIC_POSTHOG_HOST` wired into the `next.config.ts` proxy destination (no longer dead config). (5) `library-docs.md` PostHog section rewritten to match the live instrumentation-client.ts + proxy setup. Builds + `tsc` clean.

---

- **Profile page (feature 05) — full UI with mock data, no save logic.** `/profile` (`app/(protected)/profile/page.tsx`, server) renders a single stateful client orchestrator `ProfileForm` inside a centered `max-w-3xl` column on `bg-background`. Three cards stack at `gap-6`: `CompletionIndicator` → `ResumeUpload` → Profile Information form, then a full-width **Save Profile** button. Build key decisions:
  - **Established the in-app form system + content-card shell** (all imprinted in `ui-registry.md`): reusable `Field`, `SelectField`, `TagInput`, `WorkExperienceItem` primitives in `components/profile/`, and the canonical white content card (`rounded-2xl border border-border bg-surface p-6` + the standard card shadow). These are the patterns future forms (Find Jobs controls, job details) must match.
  - **Completion banner is driven live from form state**, not a static mock. A 10-field checklist computes `percent` + `missing`, so editing the form updates the ring and missing-field pills in real time. Mock initial state matches the design exactly (70%, missing **Phone/Location/Education**). The banner self-hides at 100%. The ring is always error-toned (it's an attention state), matching the design's red ring.
  - **Cover Letter Tone dropdown omitted** — the build-plan (feature 05) lists it under Job Preferences, but the delivered design does not show it and cover-letter generation is explicitly **out of scope** (`project-overview.md`). Design is source of truth + the user asked for the page "exactly as shown", so it's omitted. `profiles.cover_letter_tone` stays in the schema unused (non-breaking). Revisit only if cover letters ever come into scope.
  - **No new dependencies.** Icons are inline SVGs (project convention — no lucide/shadcn installed). Native `<select>` + native checkbox (`accent-accent`) rather than pulling in a UI library. The architecture's listed `ResumePreview.tsx` was **not** built — there's no resume preview in the design and nothing to preview until resume generation (feature 08).
  - **Mock prefill, no persistence.** Form state is local `useState` seeded from a `INITIAL_STATE` constant; Save Profile, resume upload, and Generate Resume are inert (wired in features 06/08). `lib/insforge-server.ts` still not created — first needed in feature 06.
  - **Tailwind v4 reality reaffirmed.** AGENTS.md says "use Tailwind 3.4" but the live codebase (globals.css `@theme`, `tailwindcss@^4`, all UI docs) is v4 — followed the codebase. Used `bg-error/10` (token + opacity modifier) and `accent-accent` (v4 accent-color utility); both are token-based, not raw hex/colors.

---

- **Profile save (feature 06) — client-side, not a Server Action.** Planned as a server-owned-cookie migration + `saveProfile` Server Action, but **reversed during implementation** after reading the installed `@insforge/sdk@1.4.0` source. The migration is not viable for our browser OAuth (PKCE) flow:
  - The browser client **auto-exchanges** `insforge_code` in its constructor (`index.mjs:895`, unconditional, no disable flag) — single-use, so our callback can't forward the code to a server route.
  - The browser exchange posts to InsForge with `credentials:"include"`, so the **refresh token is set as an httpOnly cookie on InsForge's domain, never ours** — `proxy.ts`/server client can't read it.
  - `insforge.auth` exposes **no public token accessor** (`getAccessToken`/`getSession` are on the private `TokenManager`); `getCurrentUser()` returns only `{ user }`. So the client can't hand a token to the server either.
  - **Conclusion:** server-side user-scoped writes aren't cleanly achievable under client-session OAuth without a deeper solution we can't verify statically. The full server-cookie migration stays **deferred** (the SDK *does* ship `@insforge/sdk/ssr` with `createServerClient/createBrowserClient/createRefreshAuthRouter/updateSession/setAuthCookies`, so it's revisitable as a live-verified spike — needed when Phase-3 agent API routes require server-side writes).
  - **What we built instead:** all profile reads/writes run on the **authenticated browser client** via a new client data module **`lib/profile.ts`** (`loadProfile`, `saveProfile`, `computeCompletion`, `emptyProfile`, `emptyRole`, `toRow`/`fromRow`). DB logic lives in `lib/` (not the component), keeping the boundary. No `actions/profile.ts`, no `lib/insforge-server.ts`, no `proxy.ts`.
- **Other feature-06 facts:**
  - **DB API is `insforge.database.from(...)`** (confirmed in the installed SDK) — the old `library-docs.md` `insforge.from(...)` was wrong; corrected.
  - **Storage `upload(path, file)` has NO `upsert` option** and auto-renames on key conflict. To overwrite the resume at the fixed `resumes/{user_id}/resume.pdf` we **`remove()` then `upload()`**. (The build-plan/library-docs `upsert:true` was wrong for this SDK; corrected.) Profile row uses `.upsert(row, { onConflict: "id" })` (lazy create keyed on `id = auth user id`).
  - **`profile_completed` fires client-side** (`trackProfileCompleted()` in `lib/analytics.ts`), once, when a save first reaches the complete state (`completedFired` ref seeded from the loaded profile). Moved to the **client** column of the events table. The unused `trackProfileCompleted(userId)` server stub in `lib/posthog-server.ts` is left in place but is dead.
  - **Type coercion done in `toRow`:** `years_experience`→int (`null` if NaN), `skills`/`industries`→`text[]`, `job_titles_seeking`/`preferred_locations`→`text[]` (comma-split, trimmed), `work_experience`/`education`→jsonb. `fromRow` reverses it (arrays joined back to comma strings for the single-line inputs).
  - **Schema:** added `completion_percent integer DEFAULT 0` + `missing_fields text[] DEFAULT '{}'` to `profiles` (verified live). Persisted on every save alongside `is_complete`.
  - **Prefill is client-side** (`ProfileForm` loads on mount via `loadProfile`, shows a spinner while loading) — server-side prefill isn't possible without a server-readable session. Email is read-only from `useAuth().user.email`. `INITIAL_STATE` mock removed.
  - **Resume File lifted** from `ResumeUpload` into `ProfileForm` (props `onFileSelected`/`selectedFileName`); PDF + 5MB validated in `ResumeUpload` with an inline error. Uploaded on Save.

- **Profile UX enhancements (feature 06b, 2026-06-17)** — user-requested polish after manually verifying 06. New dependency **`libphonenumber-js`** (only new dep; in approved list). New shared primitives in `components/ui/`: `Modal` (native `<dialog>`, top layer — avoids the forbidden `position:fixed`), `Combobox` (searchable single-select + "Other"), `MultiSelect` (searchable → chips); shared hook `lib/useClickOutside.ts`. New profile components: `PhoneField`, `MonthYearPicker`, `WorkExperienceCard`, `WorkExperienceModal`. New data: `lib/options.ts` (US work-auth + industries + the moved experience/remote/degree lists) and `lib/universities.ts` (~180 US universities). Decisions:
  - **Phone** stores canonical **E.164**; country dropdown (emoji flags + dial codes from libphonenumber + `Intl.DisplayNames`) + `AsYouType` formatting. Flags render as letters on non-emoji-flag platforms (e.g. Windows) — accepted.
  - **Dates** use a themed **month+year** picker (resume-standard, value `"January 2022"`) — not a full day picker, not native HTML.
  - **Work Experience → cards + modal.** "+ Add role" / edit open `WorkExperienceModal` (blank / pre-populated); cards show title·company + date range with edit/delete. **Delete persists immediately** (calls `saveProfile`); add/edit persist on Save Profile. New users start with **0 roles** (`emptyProfile.workExperience = []`).
  - **Dropdown datasets:** Work Authorization → US statuses (US Citizen, Green Card, H-1B, F-1 OPT/STEM OPT/CPT, J-1, L-1, TN, O-1, Require Sponsorship, Other). Industries → `MultiSelect` from a fixed list (was free-text TagInput). Institution → `Combobox` over ~180 US universities + **Other** (free-text, helper for non-US). **Note:** changing work-auth values means any pre-06b saved `work_authorization` value won't match a new option — acceptable (dev).
  - **Validation (#6):** `error?: string` added to Field/SelectField/TagInput/Combobox/PhoneField. On first Save click (`showErrors`), required fields show inline red errors (+ section notes for work experience / education); the completion card lists the missing fields. Save still proceeds (partial profiles allowed).
  - **Completion card (#7):** shown until 100%, **5-tier color-coded** (dark-red <40 / red <60 / amber <80 / light-green <90 / green) with the whole card tinted (`bg-<tier>/10 border-<tier>/30`) and ring/%/icon/pills in the tier color. Added one token `--color-error-dark` (globals.css + ui-tokens.md). **This color scheme is an explicit user request and intentionally overrides the error-red mockup for this card** — consistent with the design source-of-truth rule's "unless the user explicitly says otherwise" clause (see memory `design-source-of-truth`).
  - Verified: `tsc`, `eslint`, `next build` all clean. Live behavior (pickers, phone formatting, modal, delete-persist, validation) to be eyeballed by the user in a logged-in session.

- **Resume persistence, save UX & preview (feature 06c, 2026-06-23)** — hardening before feature 07 reads the uploaded resume. No new dependencies. Decisions:
  - **Store the deterministic storage KEY, not the returned `url`.** `lib/profile.ts` now writes `path` (`{user_id}/resume.pdf`) into `profiles.resume_pdf_url` (column name kept; it holds a key). **Verified against the live DB:** the bucket is private and the old code persisted a 158-char `…/objects/{id}%2Fresume.pdf?v=<hash>` URL — fragile (per-overwrite `?v=` hash) and unusable as a link. Existence/label/preview now key off the deterministic key. **Migrated the one existing dev row** URL→key via `run-raw-sql` (`resume_pdf_url = id || '/resume.pdf'`). The single-resume constraint lives in the **path**, not the column — future multi-resume = a `resumes` table (rows, not jsonb array) + `{user_id}/{resume_id}.pdf`; multi-profile = separate migration (profiles gains a surrogate PK). Both deferred (YAGNI); neither blocked by this.
  - **Added `downloadResume(key)`** — authenticated `download()` → `new Blob([data], { type: "application/pdf" })`. `ProfileForm.handleViewResume` makes an object URL, `window.open(_, "_blank", "noopener,noreferrer")`, and `revokeObjectURL` after 60s (kept alive long enough for the new tab). Client-only; **feature 07's server-side `pdf-parse` still has the known client-session token gap** — unchanged by 06c.
  - **UI refinement pass (cosmetic, same session):** the **view affordance is the dropzone filename rendered as a blue link** (`text-info-dark`, `ExternalLink` icon) — no separate View button (Decision: #3 Option 1; the metadata-row + Delete + multi-resume list is **deferred to the future `resumes`-table / multi-profile work**, since it needs filename/size/date we don't store). Empty-state placeholder is **"Upload your resume (PDF)"**. **Save resume** shows **only while a file is staged-but-unsaved** (no idempotent message needed there). **Extract + Generate are equal half-width buttons** (`grid grid-cols-2`, `fullWidth`) under a center-aligned prompt. **Message convention:** idempotent + error messages are **red** (`error` tone), success green, `info` neutral; all status lines **auto-dismiss after 5s** (notification-style) while per-field required errors persist. Caveat: original filename isn't persisted, so the blue link falls back to "View your uploaded resume (PDF)" after a reload.
  - **Final polish pass:** (1) **spelling unified** — standardized all user-facing + doc copy on English "resume"/"Resume" (removed the French "résumé" variants I'd introduced). (2) **Unsaved-changes banner** — `ProfileForm` tracks `isDirty` (form snapshot vs last save, or a staged resume); a red `border-error/30 bg-error/10` banner with `CircleAlert` + "You have unsaved changes." + a **Save changes** button shows at the top of the column whenever dirty. (3) **Save Profile button states** — "Saving…" / "Save Profile" (dirty) / "Saved" (clean, disabled). The bottom idempotent "Profile already saved" message is now unreachable from the UI (banner + disabled-clean button supersede it); guard kept defensively.
  - **Decision A — separate button, no rename:** kept **Select Resume** (file picker); added an inert **Extract Profile from Resume** button (`Sparkles`, `disabled={!hasStoredResume}`) as feature 07's home. Selecting a file and extracting are distinct actions — renaming would conflate them and break extract-from-already-saved.
  - **Dedicated Save resume** button persists the staged file immediately via the same `saveProfile` upsert the delete-role flow uses; the bottom **Save Profile** still persists any staged resume too. A resume save also snapshots the current (possibly partial) form — consistent with delete-role and allowed.
  - **Duplicate-click guards are UX behavior, not a DB fix** — the DB can't duplicate (single upsert on `id` + fixed path). `ResumeStatus` ({text, tone}) status line drives "Resume uploaded." / "File already uploaded." (no new staged file) / "Profile already saved — no changes to save." (dirty-tracked via a JSON snapshot of the form + staged-file presence). Tone→class: info `text-text-secondary` / success `text-success` / error `text-error` — imprinted as the canonical inline-feedback pattern.
  - **On the original "disappears" report:** the DB layer was **not** losing the value (the row had a URL), so the symptom was a transient upload failure during testing and/or the post-save label switching to generic text. The key-based design makes existence reliable across save+refresh regardless. **Still requires a logged-in eyeball** (client-session) to confirm end-to-end.
  - Verified: `tsc`, `eslint`, `next build` all clean.

- **AI Profile Extraction (feature 07, 2026-06-23)** — wired the Extract button to real extraction. New deps **`openai`**, **`pdf-parse`** (v2), **`server-only`**. Decisions:
  - **Client POSTs the PDF bytes (FormData) to a stateless route** `app/api/resume/extract/route.ts` (`runtime="nodejs"`) — bytes in → JSON out, no token. Chosen over "route reads Storage server-side" after **re-confirming the client-session gap against the installed SDK**: `@insforge/sdk@1.4.0` exposes **no public access-token getter** (`getAccessToken`/`getSession` live on the private `TokenManager`; the client surfaces only a `setAccessToken` *setter* + `getHttpClient()`), so a tokenless route can't satisfy RLS to read the private bucket. The FormData path also handles a **freshly-staged (unsaved) file**, which isn't in Storage at all. For a saved resume the client first `downloadResume(key)`→Blob (RLS-checked on the live session), then POSTs it.
  - **Data is safe; the open route is a cost surface, not a data surface.** The route reads no stored data — it only processes bytes the caller already holds — so there's no cross-user exposure. But it's **publicly reachable + unauthenticated** (`AuthGuard` is client-only; no `proxy.ts`), so it's hardened with hard input ceilings (PDF-only, ≤5MB, text truncated to 15k chars, GPT `max_tokens: 800`) to bound per-call cost. **Proper route auth is deferred to the Phase-3 server-cookie migration**, which the agent routes (10/13) need too.
  - **Extraction core in `lib/resume-extractor.ts`** (server-only): `pdf-parse` v2 → text (empty/short → friendly error), GPT-4o (`gpt-4o`, `json_object`, temp 0.3) → JSON **coerced/validated server-side** before it reaches the client (invalid enum values dropped against `lib/options`, unknown industries filtered to the fixed list, roles capped at 3). Shared `lib/openai.ts` client (OpenAI **direct**, `OPENAI_API_KEY` — per architecture.md, not the InsForge/OpenRouter boilerplate).
  - **pdf-parse v2 reality** (differs from training data / v1): no debug-on-import bug, no `lib/pdf-parse.js` workaround. API is a class — `new PDFParse({ data: Uint8Array }).getText()` → `{ text }`, then `destroy()`. Added `serverExternalPackages: ["pdf-parse", "pdfjs-dist"]` to `next.config.ts`. Smoke-tested in Node against a generated PDF. The v1 `@types/pdf-parse` stub was installed then **removed** (v2 ships its own types; the stub conflicts).
  - **Empty → populate directly; non-empty → per-field review** (user's choice over a single confirm). `isProfileEmpty(form)` (ignores the always-present email + defaulted selects) decides. New `ResumeExtractReview` modal (reuses the `Modal` primitive) lists each extracted field current→extracted with accept toggles (default all on); `mergeExtractedProfile(form, extracted, acceptedKeys)` applies only accepted fields — un-accepted/un-extracted fields are **never blanked**. Extraction **never saves** — the form goes dirty and the user saves via the existing flow.
  - **No new analytics event** — `code-standards.md` is the canonical event table and 07 adds none.
  - Verified: `tsc`, `eslint`, `next build` all clean; pdf-parse text path smoke-tested. The GPT call + live in-browser flow need a logged-in eyeball.
  - **Post-verify fixes (2026-06-24, user-tested):** (1) **Work-experience bullets are now preserved, not summarized** — the prompt (system + schema) instructs GPT to keep EVERY responsibility bullet verbatim as its own newline-separated line (`- ` prefixed). The single-`string` `responsibilities` field holds them as multi-line text (the textarea renders fine); critical so no résumé detail is lost for job matching. (2) **Review modal widened** — added a `size` prop to the `Modal` primitive (`md`=max-w-lg default / `lg`=max-w-4xl); `ResumeExtractReview` uses `lg` for the side-by-side diff. (3) **Re-extract idempotency guard** — ProfileForm tracks `hasExtracted`; a second Extract click opens an "Extract again?" confirm `Modal` (Cancel / Extract again) before re-running, so an accidental costly re-extract is gated. `handleExtract` split into a sync guard + async `runExtraction`.
  - **Round 2 (2026-06-24):** (a) **Add/Edit role modal widened** to `Modal size="lg"` (matches the review modal). (b) **All skills extracted** — removed the 40-skill cap in `lib/resume-extractor.ts` (`strArray` cap is now optional; skills pass none) + prompt says include every skill, don't truncate. (c) **Skills + Industries pills are now accent-toned** — canonical chip `border-accent/30 bg-accent-muted text-accent` (TagInput + MultiSelect) so selections stand out from the white card (was neutral `bg-surface-secondary`).

- **Profile sections — projects, leadership, multi-entry education (feature 07b, 2026-06-24)** — pulled forward from Phase 8 so resume-gen 08 has structured multi-point data to toggle. Decisions:
  - **Education is now an array** (was a single jsonb object). Each entry gained an `id` + optional multi-line `highlights` (GPA/honors/coursework). **DB migrated** via `run-raw-sql`: existing object wrapped into `jsonb_build_array(... || {id, highlights})`, default flipped `'{}'`→`'[]'`. New columns `projects jsonb NOT NULL DEFAULT '[]'` + `leadership jsonb NOT NULL DEFAULT '[]'`. (Non-breaking; the one dev row migrated cleanly.)
  - **Shapes mirror work experience** (arrays of entries, newline-separated bullets): `Project {id,name,technologies,link,bullets}` (technologies = comma-separated matching signal; no dates), `Leadership {id,organization,role,startDate,endDate,current,responsibilities}` (= work experience with org/role). Caps: work 3 (existing), **education 3, projects 4, leadership 3** (UI sanity; 08 toggles handle single-page fit).
  - **Completion:** education stays required (`.some(complete entry)`); **projects + leadership are optional** (never gate the ring), like industries.
  - **Extraction (07) extended:** prompt now emits education as an array + projects + leadership (all bullets preserved verbatim); server-side coercion validates/caps each; `max_tokens` 800→**4000** so rich resumes don't truncate the JSON. Review modal + merge handle the new array keys (`EXTRACTABLE_KEYS` gained `projects`, `leadership`).
  - **UI generalized:** new shared `EntrySection` (card list + add/edit modal) + `EntryCard` + `EntryModal`, with per-type form bodies `RoleFields` (generic for work + leadership via field-name props), `ProjectFields`, `EducationFields`. **Replaced** the old `WorkExperienceItem/Card/Modal` (deleted). All four sections now render identically.
  - **Behavior change:** entry **delete is now local** for every section (dirty banner + Save Profile persist) — work-experience delete no longer persists immediately. Chosen for consistency across the four sections; the dirty banner makes the save obvious.
  - **Guardrail recorded** for 08/10/13: serialize the whole profile into agent prompts, not cherry-picked columns (memory `agents-read-profile-broadly`). Professional summary + the profile IA/clutter restructure stay deferred to Phase 8.
  - Verified: `tsc`, `eslint`, `next build` all clean. The GPT extraction of the new sections + live form UX need a logged-in eyeball.

> **Phase-3 reminder — server-cookie migration:** still the right answer for server-side agent writes (features 10/13), **route auth (incl. the feature-07 extract route)**, and LinkedIn token storage (Phase 6). Tracked for a viability spike then. See `architecture.md` Decision checkpoint, memory `auth-server-cookie-migration`, and `memory.md`.

---

## Notes

_Add notes here as the build progresses — workarounds, patterns, anything that differs from the context files._

### Icon + shared-primitive + types pass (2026-06-11, cross-cutting)

A homogeneity refactor across all built UI (homepage, login, navbar, profile), driven by the mockups:

- **Icons → `lucide-react`.** Installed and adopted as the project icon standard; **every** hand-authored inline `<svg>` icon was replaced (the lone exception is CompletionIndicator's progress ring, a graphic not an icon). Mockup-driven additions: navbar nav items now have leading icons (Dashboard `LayoutGrid`, Find Jobs `Search`, Profile `User`), the resume dropzone uses `CloudUpload`, and **Generate Resume from Profile** got its `FileText` icon. Full icon→usage map in `ui-rules.md` → Icons. Icons size via Tailwind and color via token text classes (`currentColor`), never brand/raw hex. **Decision:** the shared Navbar shows nav icons in *all* contexts (marketing + app) for homogeneity, even though the landing-page mockup omits them — one shared component, and the app mockups (profile/dashboard) show icons.
- **Shared UI primitives in `components/ui/`** (project does **not** use shadcn — these are ours): `Button.tsx` (variants primary/secondary/dark/ghost/link, sizes sm/md/lg/block, `fullWidth`/`icon`/polymorphic `href`→Link, + `buttonClasses` helper), `Card.tsx` (canonical content card), `styles.ts` (`inputClass`/`labelClass`). **Every** button/card/input across the app was refactored onto these — removed the duplicated button-class strings (CtaButtons, Navbar CTA, SignOutButton, login OAuth, TagInput Add, ResumeUpload, ProfileForm Save/Add-role), the repeated card shell (3 profile cards), and the repeated input/label strings. `code-standards.md` + `architecture.md` updated to redefine `components/ui/` as our shared primitives.
- **Types consolidation:** shared/domain types live in `types/index.ts` (`@/types`) — moved `FeatureItem` there (was local to FeatureList). Convention documented in `code-standards.md`: shared types → `types/index.ts`; component `Props` stay local unless reused across files. Profile data types (`ProfileFormState`, `WorkExperience`, `Education`, `SelectOption`) were already centralized.
- Verified: `tsc --noEmit`, `eslint`, and `next build` all clean; homepage SSR HTML confirmed rendering `lucide-layout-grid/search/user` (nav) + `lucide-play` (CTA).

### Connected Accounts / LinkedIn (2026-06-11)

- Added the **Connected Accounts** card to the profile page (`components/profile/ConnectedAccounts.tsx`, rendered between the needs-attention banner and the Resume card) — LinkedIn brand tile + "Not connected" + a `Connect LinkedIn` button. **UI only**; no real OAuth yet (button is an inert placeholder like Save/Generate). Added a `linkedin` `Button` variant (`bg-linkedin text-linkedin-foreground`) using the existing `--color-linkedin` tokens. LinkedIn glyph is an inline-SVG brand exception (lucide has no `Linkedin`), token-colored. Nothing else on the profile page was changed.
- **Scope:** LinkedIn integration added to `project-overview.md` In Scope (connection UI now; future import-jobs + assisted apply across Easy Apply + external links). Reconciled the two Out-of-Scope lines it brushed against (generic-form auto-apply, URL import) to carve out the LinkedIn capability.
- **Build plan:** Connected Accounts UI folded into feature 05; new **Phase 6 — LinkedIn Integration (Future)** added with features 18 (account connection/OAuth), 19 (job import, `source:'linkedin'`), 20 (assisted apply). Feature count 17 → 20. Feature 18 will likely force the server-owned-cookie auth migration (token storage) — flagged against `architecture.md`'s Decision checkpoint.

### Deferred — revisit in later phases (from feature 02 review)

These were accepted as fine for feature 02's scope but should be revisited when their phase arrives:

- **`AuthProvider` re-validates auth state only once on mount** (and on `signOut`). It does not refresh on tab focus or route change, so a session revoked in another tab stays stale until reload. **Revisit in Phase 2** when real authenticated data fetching lands — decide whether to add focus/route re-validation or accept the SPA default.
- **`AuthProvider` exposes `user` in context but nothing consumes it yet.** Intentional foundation. **Use in Phase 2** (e.g. pre-fill the non-editable profile email from `user.email`).
- **Homepage `CtaButtons` always link to `/login`** regardless of auth — the feature-01 deferred "→ `/dashboard` if authenticated" branch. Now that `useAuth()` exists, wire this whenever the homepage is next touched.
- **Minor convention:** `AuthProvider` props are typed inline rather than via the project's `type Props = { … }` pattern — tidy up when convenient.

_When `/remember save` is next run, fold these into `memory.md` so they survive across sessions._

### Deferred — revisit in later phases (from feature 05 review)

Accepted as fine for the mock-UI scope of feature 05; each has a clear home in a later feature unless noted:

- **Resume upload keyboard a11y → feature 06.** "Select Resume" is a `<label>` over a `display:none` file input and the dropzone has no click/keyboard handler, so keyboard-only users can't trigger upload. Fix when upload goes live (focusable trigger / make the dropzone a button).
- **Resume file validation + user feedback → feature 06.** The "PDF only, max 5MB" copy isn't enforced; non-PDF/oversize files are silently ignored with no message. Add real validation + a human-readable error on save/upload.
- ~~**Form-state → schema type coercion → feature 06.**~~ ✅ **Done (06):** `toRow` in `lib/profile.ts` coerces `years_experience`→int, arrays→`text[]` (comma-split for the single-line fields), `work_experience`/`education`→jsonb.
- ~~**Mock identity prefill → feature 06.**~~ ✅ **Done (06):** `INITIAL_STATE` removed; `ProfileForm` loads the real row on mount; Email is read-only from `useAuth().user.email` (also closes the feature-02 "use `user` in Phase 2" deferred item).
- **Inert buttons get wired later** — Save Profile + Generate Resume → features 06/08; Connect LinkedIn → Phase 6. Intentional placeholders for now.
- **No natural home — UI polish backlog (NOT tied to any feature):**
  - **Save Profile placement** — mockup shows it inside the Profile Information card; impl has it as a full-width button below. Cosmetic.
  - **No page-level `<h1>`** on `/profile` (four `<h2>`s, no h1). Heading-hierarchy a11y polish.

### Design source-of-truth rule (confirmed 2026-06-11)

The **mockups in `context/designs/` are the canonical source of truth for visuals**. Colors/shades shown in ad-hoc screenshots pasted into a prompt are **not** authoritative — ignore them and keep the mockup/token colors **unless the user explicitly says to use a screenshot's colors**. (Origin: the needs-attention banner is intentionally error-red per the mockups; a later screenshot showed orange/purple, which we deliberately did not adopt.)

### Future planning captured (2026-06-17)

User reviewed 06b (green) and flagged future work — recorded in `build-plan.md` + `project-overview.md`:
- **Feature 07** clarified: extraction must offer an **overwrite-vs-keep** choice and must also fill an **empty** profile on first upload (currently 06 only stores the file).
- **Generate Resume** (feature 08) and **Connect LinkedIn** (Phase 6) inert — expected.
- **New Phase 7 — Multi-Source Job Integrations** (Greenhouse, Workday, Glassdoor, JobRight; LinkedIn jobs already in Phase 6): one connector per source normalizing into the existing `jobs` pipeline. Placed after the Adzuna vertical slice + LinkedIn. **Feasibility-first** per source (official API → partner → Browserbase/Stagehand account access; never abusive scraping) — Glassdoor/Workday/JobRight need an access spike first.
- **New Phase 8 — Profile Overview Page** (final): `/profile` → themed read/overview (avatar, sectioned info + per-section completeness flags, LinkedIn/GitHub/Portfolio buttons, LinkedIn connected status, resume status); form moves to `/profile/edit`. Needs an `avatar_url` column + photo upload; possibly a separate `website_url` if portfolio ≠ GitHub.
- These are **planning only** — placement is my recommendation per the user's delegation; refine when each phase starts.

### Refactor backlog (auto-capture during future UI work)

- **Extract `components/ui/Popover.tsx`.** The popover shell + search header + outside-click wiring is copy-pasted across `Combobox`, `MultiSelect`, `PhoneField`, `MonthYearPicker` (consistent today, not drift). When a 5th popover is built — or one of these is next substantially edited — auto-extract a shared, adaptable `Popover` primitive and refactor the four onto it. Exact shell classes + directive are recorded in `ui-registry.md` (Shared primitives → "Popover shell").
