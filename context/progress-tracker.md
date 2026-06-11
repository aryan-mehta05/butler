# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next.

---

## Current Status

**Phase:** Phase 2 — Profile Page
**Last completed:** 05 Profile Page — Full UI (complete profile page built with mock data, no save logic; `/profile` builds + prerenders, tsc + eslint clean)
**Next:** 06 Profile Save Logic (Phase 2) — wire `ProfileForm` to a `saveProfile` Server Action, create `lib/insforge-server.ts`, upload resume to the private `resumes` bucket, compute/persist `is_complete` + completion, pre-fill on return visits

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
- [ ] 06 Profile Save Logic
- [ ] 07 AI Profile Extraction from Resume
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
- **Form-state → schema type coercion → feature 06 (correctness, easy to miss).** All `ProfileFormState` fields are **strings/string-arrays** for the UI. On save they must be coerced to the DB types: `years_experience` → integer, `skills`/`industries`/`job_titles_seeking`/`preferred_locations` → `text[]`, `work_experience`/`education` → jsonb. Don't write strings into the integer column.
- **Mock identity prefill → feature 06.** `INITIAL_STATE` in `ProfileForm` hardcodes "Faizan Ali" etc. Replace with real profile data on load; pre-fill the non-editable Email from `user.email` (ties into the feature-02 deferred item above).
- **Inert buttons get wired later** — Save Profile + Generate Resume → features 06/08; Connect LinkedIn → Phase 6. Intentional placeholders for now.
- **No natural home — UI polish backlog (NOT tied to any feature):**
  - **Save Profile placement** — mockup shows it inside the Profile Information card; impl has it as a full-width button below. Cosmetic.
  - **No page-level `<h1>`** on `/profile` (four `<h2>`s, no h1). Heading-hierarchy a11y polish.

### Design source-of-truth rule (confirmed 2026-06-11)

The **mockups in `context/designs/` are the canonical source of truth for visuals**. Colors/shades shown in ad-hoc screenshots pasted into a prompt are **not** authoritative — ignore them and keep the mockup/token colors **unless the user explicitly says to use a screenshot's colors**. (Origin: the needs-attention banner is intentionally error-red per the mockups; a later screenshot showed orange/purple, which we deliberately did not adopt.)
