# Memory — Features 10 + 10b complete (Find Jobs = authenticated job board)

Last updated: 2026-06-26

> Supersedes the feature-09 memory. Features through 08c are committed; **09, 10,
> and 10b are NOT yet committed** — user commits manually. Full per-feature
> decision log lives in `context/progress-tracker.md`.

## Where the project is

- **Phase 3. Feature 10 (Adzuna Job Discovery) and 10b (Find Jobs as a job board)
  are complete.** `/find-jobs` is a real, authenticated job board: live Adzuna
  search with filters + pagination, and resume/profile matching as an **opt-in**
  feature.
- **Next: feature 11** — the deferred full LinkedIn-grade filter suite + the
  select-&-bulk-match UI (both provisioned; see below).
- Auth still **client-session** for pages (`AuthGuard`); agent **routes** are now
  authenticated via a per-request Bearer token (see Decisions). `/dashboard` still
  a `ComingSoon` stub.

## What was built (this session)

**Feature 10 (then largely superseded by 10b):** the per-request Bearer-token
server-auth pattern + the first authenticated agent route.

**Feature 10b — the current design.** Decoupled discovery from AI matching.
- `lib/insforge-server.ts` — `createInsforgeServer(token)`, `verifyUser(token)`,
  `bearerFromRequest(req)` (per-request bearer server client).
- `getSessionToken()` in `lib/insforge-client.ts` (reads the browser's access
  token via `insforge.getHttpClient().getHeaders()`).
- `lib/adzuna.ts` — `searchJobs(filters)` → `{ jobs: DiscoveredJob[], count }`
  (filters object, page in URL path, `max_days_old`, `sort_by`, `results_per_page`
  = 20), `detectCountry`, `formatSalary`, `toDiscoveredJob`.
- `lib/job-matcher.ts` — `scoreJobs(jobs: ScorableJob[], profile)` (flat shape,
  one batched GPT-4o call, whole-profile serialized).
- `lib/jobs.ts` — `searchJobs` (client → discovery route), `matchJobs` (client →
  match route, returns scores by adzuna_id), `loadJobs` (kept, unused on board),
  `discoveredToDisplay`/`toDisplayJob`.
- `app/api/jobs/search/route.ts` (NEW) — ephemeral discovery: Bearer auth, **no
  GPT, no DB writes**, returns a page + Adzuna `count`.
- `app/api/agent/match/route.ts` (NEW) — Bearer auth + hourly rate limit (the GPT
  cost surface); scores ≤20 jobs, **upserts by `(user_id, adzuna_id)`**, writes
  `agent_runs`/`agent_logs`, fires `job_found`.
- Deleted `app/api/agent/find/route.ts` (the old coupled route).
- UI: `FindJobsView` (reworked orchestrator), `SearchControls` (match toggle +
  banner), `JobFilters` (prop-driven, wired), `JobsPagination` (real paging),
  `JobsTable` (Date Posted column, muted "—" for unscored).
- Schema (via `run-raw-sql`, verified live): `jobs.adzuna_id text`,
  `jobs.posted_at timestamptz`, `CREATE UNIQUE INDEX jobs_user_adzuna_uniq ON
  jobs (user_id, adzuna_id)`.
- Types: `Job.matchScore` is now `number | null`; added `Job.postedAt`;
  `Job.foundAt` optional.

## Decisions made

- **Per-request Bearer token authenticates agent routes WITHOUT the cookie
  migration.** Browser sends its access token; the route verifies via
  `createServerClient({ accessToken }).auth.getCurrentUser()` and writes DB rows
  as that user (RLS satisfied). The proxy.ts/server-cookie migration is now only
  needed for SSR-gated *pages* + LinkedIn token storage. (Corrects the earlier
  "no way to give the server a token" conclusion.)
- **Discovery ⟂ matching.** Discovery (`/api/jobs/search`) is cheap + ephemeral
  (no GPT, no writes). Matching (`/api/agent/match`) is the only GPT + write path,
  rate-limited, opt-in (toggle now; select-&-match later).
- **Ephemeral + persist-on-action.** Search results are displayed, not saved; a
  job is persisted only when matched (later: details/research), upserted by
  `adzuna_id` so re-matching never duplicates. Avoids table bloat; feeds 12/13.
- **Cost-abuse hardening:** both routes 401 before any spend (curl-verified);
  hourly per-user match limit (429); bounded inputs/results/tokens.
- **Batched scoring:** one GPT call per match (profile serialized once).
- **Date Posted replaces Date Found** on the live board (every fresh result's
  found-time is ~now). `found_at` still stored for matched jobs.
- Match-score colors / `MATCH_THRESHOLD = 70` unchanged (`lib/utils.ts`).

## Problems solved

- **Getting the access token client-side** (docs said "no public token
  accessor"): use `insforge.getHttpClient().getHeaders()["Authorization"]` after
  `getCurrentUser()`; fail closed if it equals the anon key.
- **Server-side writes as the user**: `createServerClient({ accessToken })` puts
  the token in the normal `userToken` slot → RLS `auth.uid()` resolves; upsert
  with `onConflict: "user_id,adzuna_id"`.
- **Stale Next type error after deleting a route**: `.next/types` referenced the
  deleted `find` route — a fresh `next build` regenerates it (not a code error).
- **No-duplicate re-match**: unique index `(user_id, adzuna_id)` (NULLs distinct,
  so url-sourced jobs with null adzuna_id are unaffected).

## Current state

- `tsc`, `eslint`, `next build` all clean. Routes `/api/jobs/search` +
  `/api/agent/match` registered; old `find` removed.
- Both auth gates return 401 with no/bogus token — **no Adzuna/GPT spend**
  (curl-verified). Schema columns + index confirmed live.
- **Needs a logged-in eyeball** (AuthGuard gates the page client-side): the live
  board UX (search → results → toggle/match → scores fill → pagination → date
  filter) and the no-duplicate re-match + PostHog events.
- `/imprint` + this `/remember save` done. Docs updated: architecture,
  library-docs, progress-tracker, ui-registry, memory (`find-jobs-architecture`).

## Next session starts with

**Feature 11** — both deferred pieces, already provisioned:
1. **Full filter suite** (LinkedIn-grade): salary, distance, job type, advanced
   keyword. One-line adds — a param in `lib/adzuna.searchJobs(filters)` + a
   control in `components/find-jobs/JobFilters.tsx`.
2. **Select-&-bulk-match (#7):** row checkboxes + a "Match selected" action that
   calls the existing `POST /api/agent/match` with the selected subset (no backend
   change — it already accepts an arbitrary jobs array, ≤20).
Optionally: a Matched/Saved jobs view using the kept `loadJobs`.

## Open questions

- **Date Found vs Date Posted:** I replaced "Date Found" with "Date Posted" on the
  board; user may want both columns — confirm.
- **Retrofit the older cost surfaces:** the feature-07 extract + feature-08
  draft/generate routes are still unauthenticated cost surfaces — apply the same
  Bearer-token gate when convenient.
- **agent_runs semantics:** discovery no longer creates runs; only matching does.
  Fine for now; revisit if a search-history view is wanted.
