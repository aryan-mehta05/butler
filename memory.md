# Memory — Profile (Features 05 → 06 → 06b) + LinkedIn + future planning

Last updated: 2026-06-17

## What was built (most recent first)

**Feature 06b — Profile UX enhancements (user-requested, after manually verifying 06).** All client-side; `tsc`/`eslint`/`next build` clean.
- **PhoneField** (`components/profile/PhoneField.tsx`) — country dropdown (emoji flag + dial code, searchable) + as-you-type formatting via **`libphonenumber-js`** (new dependency). Stores canonical **E.164** in `phone`; parses back on load.
- **MonthYearPicker** — themed month+year popover for work-experience dates (value `"January 2022"`); replaced plain/native date inputs.
- **Work Experience → cards + modal.** `WorkExperienceCard` (compact, edit/delete) + `WorkExperienceModal` (add blank / edit populated, Cancel/Save). **Delete persists immediately** (`saveProfile`); add/edit persist on Save Profile. New users start with 0 roles.
- **Dropdown datasets** (`lib/options.ts`, `lib/universities.ts`): Work Authorization → US statuses; Industries → `MultiSelect` from a list; Institution → `Combobox` (~180 US universities) + **Other** (free text, non-US helper).
- **Shared primitives** (`components/ui/`): `Modal` (native `<dialog>`), `Combobox`, `MultiSelect`; hook `lib/useClickOutside.ts`. `error?` prop added to Field/SelectField/TagInput.
- **Inline validation** — required fields show red errors after first Save click (`showErrors`); save still proceeds (partial allowed). Completion card also lists missing fields.
- **CompletionIndicator** — shown until 100%, **5-tier color-coded** + card tinted; added token `--color-error-dark`.

**Feature 06 — Profile Save Logic (client-side).** Planned as a server-cookie migration + Server Action, but **reversed after reading the SDK source** (see Decisions). Built `lib/profile.ts` (`loadProfile`/`saveProfile`/`computeCompletion`/`emptyProfile`/`emptyRole`/`toRow`/`fromRow`) using the **authenticated browser client** (`insforge.database.from(...)`, `insforge.storage.from(...)`). Prefill on mount, Email read-only from `useAuth().user.email`, `profile_completed` fires client-side, schema gained `completion_percent` + `missing_fields`.

**Feature 05 — Profile Page UI** + the **icon/shared-primitives/types refactor** + **LinkedIn "Connected Accounts"** card (UI only). Shared primitives `Button`/`Card`/`styles.ts`; all icons `lucide-react`.

## Decisions made (load-bearing)

- **Auth stays client-session; user-scoped writes run on the browser client.** The server-owned-cookie migration is **not viable for our browser OAuth** in `@insforge/sdk@1.4.0`: the browser client auto-exchanges `insforge_code` (unconditional, single-use), the refresh token lands as an httpOnly cookie on **InsForge's** domain (not ours), and `insforge.auth` exposes no public token accessor. (Detail in memory `insforge-sdk-auth-reality` + `auth-server-cookie-migration`.)
- **DB API is `insforge.database.from(...)`** (not `insforge.from`). Storage `upload(path,file)` has **no upsert** + auto-renames → overwrite = `remove()` then `upload()`. Profile row = `.upsert(row,{onConflict:"id"})`.
- **Design source of truth = mockups + `ui-tokens.md`; ignore ad-hoc screenshot colors UNLESS the user explicitly says otherwise** (memory `design-source-of-truth`). The 06b completion color-coding is such an explicit override.
- **Tailwind v4**; **icons always lucide** (inline `<svg>` only for non-icon graphics or brand logos lucide dropped); **`components/ui/` = our primitives** (not shadcn); **shared types → `types/index.ts`**.

## Problems solved

- **`@insforge/sdk@1.4.0` SDK reality** (verified from source): unconditional OAuth auto-exchange, refresh token on InsForge's domain, no public token accessor → forced the client-side-save decision. `getCountries()`/`AsYouType` (libphonenumber) example digits the user gave were invalid numbers (US area codes can't start with 1) — real numbers format correctly.
- Native `<dialog>` used for the modal to satisfy "no `position: fixed`" (ui-rules) while staying accessible.

## Current state

- `/profile` fully functional client-side: load → edit (themed pickers, phone formatting, WE modal, dropdowns, inline validation) → Save → persists to `profiles` + resume to `resumes/{user_id}/resume.pdf`. 06 verified manually by the user; 06b confirmed working by the user. Build green. **User is committing manually; this work is final.**
- Inert/placeholder: Generate Resume (feature 08), Connect LinkedIn (Phase 6).
- `lib/insforge-server.ts` / Server Actions / `proxy.ts` do NOT exist (client-session).
- `/dashboard`, `/find-jobs` still `ComingSoon`.

## Next session starts with

**Feature 07 — AI Profile Extraction from Resume** (Phase 2). Build-plan feature 07 is now sharpened: the **Extract from Resume** button (currently missing — 06 only stores the file) must (a) fill an **empty** profile on first upload and (b) offer an **overwrite-vs-keep** confirmation when fields already have values. `pdf-parse` extracts text server-side (route/edge fn — `pdf-parse` is server-only; resume is uploaded client-side), GPT-4o returns JSON matching `ProfileFormState`, user reviews then saves. Add deps `pdf-parse` + `openai`.

## Open questions / reminders

- **Phase-3 server-cookie migration — REVISIT (spike).** Server-side agent writes (features 10/13) + LinkedIn token storage (Phase 6/feature 18) genuinely need server-readable auth the browser client can't give. The migration (`@insforge/sdk/ssr`) is the right answer; open problem is the OAuth→our-domain token handoff (maybe server-mode `exchangeOAuthCode` with a browser-forwarded verifier while suppressing auto-exchange). Tracked in `architecture.md` checkpoint, `progress-tracker.md`, memory `auth-server-cookie-migration`.
- **Future phases planned (in build-plan + project-overview):** **Phase 7 — Multi-Source Job Integrations** (Greenhouse/Workday/Glassdoor/JobRight; LinkedIn jobs already feat 19) — one connector per source into the existing `jobs` pipeline, **feasibility-first** spike per source (official API → partner → Browserbase/Stagehand account access; never abusive scraping; Glassdoor/Workday/JobRight have restricted APIs to validate). **Phase 8 — Profile Overview Page** (final): `/profile` → themed read/overview (avatar, sectioned info + per-section completeness flags, LinkedIn/GitHub/Portfolio buttons, LinkedIn connected status, resume status), form → `/profile/edit`; needs `avatar_url` column + photo upload, maybe `website_url`. Sanity-check the `/profile`→`/profile/edit` routing + per-source API feasibility *in those phases*.
- **Refactor backlog — extract `components/ui/Popover.tsx`** when a 5th popover is built or one of the four (Combobox/MultiSelect/PhoneField/MonthYearPicker) is next substantially edited. Auto-implement: shared shell + search header + `useClickOutside`, kept adaptable. Exact classes + directive in `ui-registry.md` → "Popover shell"; backlog line in `progress-tracker.md`.
- Private-bucket resume reads (display/download) need authenticated `download()` not `getPublicUrl()` — wire when first displaying the resume (feature 07/08).
- Pre-06b saved `work_authorization` values won't match the new US option set — re-pick (dev-only).
- Polish backlog (no feature home): Save Profile button placement (mockup shows inside the card); no page-level `<h1>` on `/profile`.
- `trackProfileCompleted(userId)` server stub in `lib/posthog-server.ts` is now dead (event fires client-side); keep/remove the `posthog-server.ts` stub decision still open.
