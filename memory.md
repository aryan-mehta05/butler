# Memory — Profile Page (Feature 05) + Icon/Primitives Refactor + LinkedIn Section

Last updated: 2026-06-11

## What was built

Three things this session, all on top of feature 04's live DB. `tsc`, `eslint`, `next build` all clean throughout; `/profile` builds + prerenders.

**1. Feature 05 — Profile Page Full UI (mock data, NO save logic).**
- `app/(protected)/profile/page.tsx` → renders `<ProfileForm />` (server page) in a centered `max-w-3xl` column on `bg-background`.
- `components/profile/`: `ProfileForm.tsx` (client orchestrator, owns all form state), `CompletionIndicator.tsx` (needs-attention banner + SVG progress ring), `ResumeUpload.tsx` (drag/drop dropzone + Select/Generate buttons), `Field.tsx`, `SelectField.tsx`, `TagInput.tsx`, `WorkExperienceItem.tsx` (≤3 roles).
- `types/index.ts`: `ProfileFormState`, `WorkExperience`, `Education`, `SelectOption`, `FeatureItem`.
- Form sections: Personal Info, Professional Info, Work Experience, Education, Job Preferences + full-width Save Profile.

**2. Icon + shared-primitives + types refactor (cross-cutting, all built UI).**
- Installed `lucide-react`; replaced EVERY hand-authored inline `<svg>` icon across homepage/login/navbar/profile. Mockup-driven additions: navbar nav icons (Dashboard `LayoutGrid`, Find Jobs `Search`, Profile `User`), resume `CloudUpload`, Generate Resume `FileText`.
- New shared primitives in `components/ui/` (project does NOT use shadcn — these are ours): `Button.tsx` (variants `primary|secondary|dark|ghost|link|linkedin`, sizes `sm|md|lg|block`, `fullWidth`/`icon`/polymorphic `href`→Link, + `buttonClasses` helper), `Card.tsx` (canonical content card), `styles.ts` (`inputClass`/`labelClass`).
- Refactored every button/card/input across the app onto these (removed duplicated class strings). Moved `FeatureItem` type to `@/types`.

**3. LinkedIn "Connected Accounts" section (UI only).**
- `components/profile/ConnectedAccounts.tsx` — rendered in ProfileForm between the banner and Resume card. LinkedIn brand tile + "Not connected" + `<Button variant="linkedin">Connect LinkedIn</Button>`. Inert (no OAuth yet).

## Decisions made

- **Design source of truth = mockups in `context/designs/` + `ui-tokens.md`. IGNORE colors from ad-hoc screenshots unless the user explicitly says to use them.** The needs-attention banner stays **error-red** per the mockup even though a later screenshot showed orange/purple. (Saved to auto-memory `design-source-of-truth.md` + `ui-rules.md` intro.)
- **Tailwind v4 is the reality** (globals.css `@theme`, `tailwindcss@^4`) — AGENTS.md's "use 3.4" note is stale; follow the codebase.
- **Icons: always `lucide-react`.** Inline `<svg>` allowed ONLY for non-icon graphics (completion ring) or brand logos lucide dropped (GitHub `GitBranch` placeholder; LinkedIn glyph) — always token-colored, never raw brand hex.
- **`components/ui/` repurposed** for our shared primitives (not shadcn); documented in code-standards + architecture.
- **Shared types → `types/index.ts`; component `Props` stay local** unless reused across files.
- **Cover Letter Tone dropdown omitted** from the profile form (not in design; cover letters out of scope) — `cover_letter_tone` column stays unused.
- **Completion banner is live** (computed from a 10-field checklist), self-hides at 100%; mock state = 70% missing Phone/Location/Education.
- **LinkedIn added to scope.** `project-overview.md` In Scope updated; reconciled the auto-apply / URL-import Out-of-Scope lines. New **Phase 6 — LinkedIn Integration** in build-plan: features 18 (account connect/OAuth), 19 (job import `source:'linkedin'`), 20 (assisted apply). Count 17→20.

## Problems solved

- `lucide-react` v1.17 **dropped brand icons** — no `Github`/`Linkedin` exports. Used `GitBranch` for GitHub and an inline LinkedIn brand SVG (token-colored).
- `sips -c` crops from CENTER not top-left — used Python PIL to crop mockup regions for reading icons.
- A stale `next dev` server holds a singleton lock on port 3000 — kill it before starting a new dev server. Verified homepage SSR renders `lucide-layout-grid/search/user` + `lucide-play`.

## Current state

- Profile page fully built + verified (build/tsc/eslint clean). All profile buttons (Save, Generate Resume, Connect LinkedIn) are **inert UI placeholders** — wired in later features. No DB reads/writes yet.
- `lib/insforge-server.ts` still NOT created (first needed in feature 06).
- App is in Phase 2. `/dashboard` and `/find-jobs` are still `ComingSoon` placeholders.
- `/review` passed: no correctness bugs; all issues are phase-bound or polish (see deferred notes in `progress-tracker.md`).

## Next session starts with

**Feature 06 — Profile Save Logic** (Phase 2, per build-plan):
- Create `lib/insforge-server.ts` (`createServerClient({ accessToken })` from `@insforge/sdk/ssr` — there is NO `service_role`, so server writes MUST carry the user's access token).
- `actions/profile.ts` `saveProfile` Server Action → write to `profiles` table; resume upload to private `resumes` bucket at `{user_id}/resume.pdf` (`upsert:true`); save `resume_pdf_url`; set `is_complete`; `revalidatePath('/profile')`.
- **CRITICAL coercion:** `ProfileFormState` is all strings/string-arrays — coerce on save: `years_experience`→integer, `skills`/`industries`/`job_titles_seeking`/`preferred_locations`→`text[]`, `work_experience`/`education`→jsonb. Don't write strings into the integer column.
- Replace `INITIAL_STATE` mock identity with real profile prefill on load; pre-fill non-editable Email from `useAuth().user.email`.
- Private bucket → reads need authenticated `download()` not `getPublicUrl()` (verify exact SDK method against storage docs).

## Open questions

- Feature 06 private-bucket read approach: authenticated `download()` + object URL vs signed URL? (verify against storage SDK docs)
- Two UI-polish items with NO natural feature home (won't be auto-addressed): Save Profile button placement (mockup shows it inside the card; impl below it) and no page-level `<h1>` on `/profile`. Both in `progress-tracker.md` polish backlog.
- Feature 18 (LinkedIn OAuth + token storage) will likely force the server-owned-cookie auth migration (see `architecture.md` Decision checkpoint).
- Carried over: keep or remove the `lib/posthog-server.ts` stub until a server event first fires; auth events verified by code path but not observed live.
