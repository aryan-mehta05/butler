# Memory — Database Schema (Feature 04)

Last updated: 2026-06-11

## What was built

Feature 04 (Database Schema) — complete. All InsForge infra created via MCP tools (`run-raw-sql`, `create-bucket`) and verified live. No app/UI code (pure backend infra).

- **Four tables** in `public`: `profiles` (24 cols), `agent_runs` (8), `jobs` (23), `agent_logs` (7) — columns per `architecture.md`.
- **RLS enabled on all four**, 16 total policies — four **named per-operation** policies each (`*_select_own` / `_insert_own` / `_update_own` / `_delete_own`) for the `authenticated` role. `profiles` keys on `id = auth.uid()`; the other three on `user_id = auth.uid()`.
- **CHECK constraints** (DB-enforced) on the hard invariants only: `jobs.source ∈ (search,url)`, `agent_runs.status ∈ (running,completed,failed)`, `agent_logs.level ∈ (info,success,warning,error)`. Profile enums left free text.
- **`updated_at` trigger** (`public.set_updated_at()` BEFORE UPDATE on `profiles`) + 6 user-scoped indexes (jobs `(user_id,found_at DESC)` & `(user_id,match_score DESC)`, agent_runs `(user_id,started_at DESC)`, agent_logs `(user_id,created_at DESC)`, plus `run_id` indexes).
- **Private `resumes` storage bucket** (`isPublic: false`).
- **Docs updated:** `context/progress-tracker.md` (04 checked, status → next is 05, full decision record), `context/library-docs.md` (new "Schema & RLS (live)" section + corrected private-bucket Storage guidance), `context/architecture.md` ("As built" note reconciling FK/RLS drift). `ui-registry.md` untouched (no UI).

## Decisions made

- **Schema built to be steadfast across future auth changes** (explicit user requirement). RLS keys on `auth.uid()` (= `auth.jwt()->>'sub'`, JWT-derived). The client-session → server-owned-cookie migration in `architecture.md` only moves *where the JWT lives* (header → httpOnly cookie) — same token, so `auth.uid()` resolves identically and **no schema or policy change is required**. Steadfast layer = tables/columns/types/FKs/CHECKs; swappable layer = RLS policies / `updated_at` trigger / grants / storage path convention (all independent, idempotent objects). New needs = non-breaking `ALTER TABLE ADD COLUMN`, never a rebuild.
- **FKs target `auth.users(id)`, NOT `profiles`** — `architecture.md` said "References profiles" but FK'ing to `auth.users(id) ON DELETE CASCADE` decouples job/run/log inserts from profile-row existence (agent can write before a profile exists). `profiles.id` also → `auth.users(id)`. `jobs.run_id → agent_runs ON DELETE SET NULL`; `agent_logs.run_id → agent_runs CASCADE`, `agent_logs.job_id → jobs SET NULL`.
- **CHECK constraints on hard invariants only** (not all enum-ish columns) — profile enums (`experience_level`, `remote_preference`, `cover_letter_tone`, `work_authorization`) stay free text for flexibility.
- **`updated_at` trigger only** — profile row created lazily by the app in feature 06, no trigger on `auth.users`.
- **Bucket private + app-enforced `{user_id}/` paths** — `create-bucket` only exposes `isPublic` true/false; no per-folder ownership at the bucket layer, so isolation is the path convention in app code, not hard per-object ownership.
- **`jobs` "tailored fields" omitted** — `build-plan.md` mentions them but `architecture.md` lists none and tailoring is out of scope; non-breaking ADD COLUMN if ever needed.

## Problems solved

- **InsForge is Supabase-shaped:** confirmed via `run-raw-sql` that it has an `auth.users` table and `auth.uid()` / `auth.jwt()` / `auth.role()` functions; `auth.users.id` is uuid. RLS is the standard Postgres model.
- **No `service_role` in this instance** — only `anon` and `authenticated` roles exist. Consequence: **every server-side write must carry the user's access token** (`createServerClient({ accessToken })`) or RLS rejects it. There is no admin bypass for app code; admin DDL only via the `run-raw-sql` MCP tool. This is locked in for features 10 & 13 (agent writes).
- **Private bucket means `getPublicUrl()` won't work** — resume reads need authenticated `download()` (or a signed URL). Flagged for feature 06.

## Current state

- DB layer fully live and verified (tables, RLS, policies, CHECKs, indexes, trigger, bucket all confirmed via `pg_class`/`pg_constraint`/`pg_policy` queries).
- App is still at Phase 1 end. `/dashboard`, `/profile`, `/find-jobs` are still `ComingSoon` placeholders. No code reads/writes these tables yet.
- `lib/insforge-server.ts` still NOT created (deferred to Phase 2 — first needed in feature 06). `lib/posthog-server.ts` product-event helpers still stubs.

## Next session starts with

- **Feature 05 — Profile Page (Full UI)** (start of Phase 2, per `context/build-plan.md`): build the complete profile page UI with **mock data only, no save logic**. Sections: profile-needs-attention banner (completion ring + missing-field tags), Resume upload area (drag/drop, PDF-only, Select Resume + Generate Resume buttons), and the Profile Information form — Personal Info, Professional Info, Work Experience (up to 3 roles), Education, Job Preferences — plus Save Profile button. Read `ui-tokens.md` / `ui-rules.md` / `ui-registry.md` first; run `/imprint` after to capture new component patterns. Consider `/architect` before building.

## Open questions

- **Feature 06 (Profile Save):** decide the private-bucket read approach — authenticated `download()` + object URL vs signed URL. Verify the exact SDK method against the storage SDK docs at that point. Also: `lib/insforge-server.ts` gets created here (`createServerClient({ accessToken })`).
- Keep the unused `lib/posthog-server.ts` stub, or remove until Phase 2 first fires a server event? (carried over — still open.)
- Auth events (`sign_in_started`, etc.) verified by code path but not observed live — confirm in a later phase that runs the OAuth round-trip. (carried over.)
