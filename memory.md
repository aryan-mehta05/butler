# Memory — Feature 11 (Find Jobs full filters + bulk-match), reworked through 11d

Last updated: 2026-06-26

> Supersedes the 10/10b memory. Phase 3. Features **09, 10, 10b, 11, 11b, 11c, 11d are all
> NOT yet committed** (user commits manually). Full per-feature decision log is in
> `context/progress-tracker.md` (read the 11 / 11c / 11d blocks — they supersede each other in order).

## ⚠️ DO FIRST next session (before any feature-12 code)

1. **Run `/imprint`** for the Find Jobs work (11/11b/11c/11d). `ui-registry.md` was updated **by hand**,
   but the `/imprint` skill pass was **never run** for the new/changed components — `SelectionBar.tsx`,
   `SessionExpiredModal.tsx`, reworked `JobFilters.tsx` / `FindJobsView.tsx` / `JobsTable.tsx`. Do this first.
2. **Live eyeball-verify feature 11** — it is **code-complete but NOT user-verified**. `tsc`/`eslint`/
   `next build` are clean and the auth gate + Adzuna freshness were curl-verified, but the page is
   client-`AuthGuard`-gated so the in-browser flow was never driven. Verify logged-in (list below).

## What was built (this session)

The Find Jobs board went from "filters break / empty table" to a coherent **pool + client-filter** model,
across four sub-features (all reworks of the same feature 11):

- **11** — full LinkedIn-grade filter suite + select-&-bulk-match (originally server-side Adzuna filters).
- **11b** — moved most filters client-side; added profile-seeded filters; added a **Session Expired modal**
  (`AuthProvider.markSessionExpired()` → `SessionExpiredModal` → `/login?reason=session-expired`).
- **11c** — the model the user actually wanted: **Adzuna call = title(s) + location ONLY**; fetch a
  **~150-job pool** (`searchJobsPool`, ≈3 calls across the user's roles, deduped); **ALL filtering /
  sorting / pagination client-side** over the pool. Removed Distance + Title-only filters.
- **11d** — fixed the match-502 bug; added freshness baselines; made Experience Level a query-expansion.

Files (all under `lib/`, `app/api/jobs|agent/`, `components/find-jobs/`, `components/auth/`):
`lib/adzuna.ts` (searchJobs = title+location+`max_days_old=14`+`sort_by=date`; new `searchJobsPool`),
`app/api/jobs/search/route.ts` ({titles,location} only), `lib/jobs.ts` (`JobFilters={titles,location}`,
`SearchResult` returns the pool, `expired` flag), `lib/job-matcher.ts` (`max_tokens` 1500→**4000**,
resilient `JSON.parse`, tighter prompt), `JobFilters.tsx` (all-client, sort Newest/Most relevant/Highest
salary), `FindJobsView.tsx` (pool, `filterAndSort`, `expandTitles`, profile seed, selection),
`JobsTable.tsx` (checkbox column), new `SelectionBar.tsx`, new `SessionExpiredModal.tsx`,
`AuthProvider.tsx` (+`markSessionExpired`), login page (`?reason=session-expired` notice).

## Decisions made

- **Adzuna URL carries NO user filters** — only title + location + `category=it-jobs` + freshness
  baselines (`max_days_old=14`, `sort_by=date`). Everything user-facing filters the fetched **pool**
  client-side. (User was emphatic; do not put filters back in the API URL.)
- **~150-job pool** (≈3-call budget) so client filters have enough to work with; multi-title initial
  load = `currentTitle` ∪ `jobTitlesSeeking` (deduped, cap 3); manual search = the one typed title.
- **Profile auto-seed** on open: salary + remote + location + titles. **NOT experience/employment**
  (Adzuna can't label them → auto-applying emptied the list).
- **Experience Level = a SEARCH control, not a filter** — selecting it re-queries Adzuna with
  seniority-qualified title variants (`expandTitles`). The old title-keyword experience filter was
  removed (unreliable). True **YoE-based gating is deferred to the job-details page** (Phase 12/13),
  because Adzuna's search `description` is a 500-char intro snippet with **no YoE** (verified: 0/15).
- **Freshness is NOT a paid plan** — Adzuna has ~4h-old jobs; we were fetching by *relevance* (default),
  which buried them. `sort_by=date` fixes it. Sub-hour/real-time isn't available on Adzuna (Phase-7).
- **Match-502 root cause:** `max_tokens:1500` truncated the JSON for a full 20-job page → `JSON.parse`
  threw. Fix = bump to 4000 + resilient parse (never throws/502).
- **`jobs.source`** = origin badge (`search`/`url`/future linkedin/greenhouse); always "Search" today —
  a multi-source placeholder, left as-is.
- **`jobs.found_at`** ("Date Found") retained in DB+type for a future Matched view; not shown on the board.

## Problems solved

- Empty-table-on-filter → caused by per-page client filtering + server re-query compounding + a too-strict
  experience keyword filter. Fixed by the pool model + moving experience to query-expansion.
- Match toggle 502 after a fresh search (truncated GPT JSON) → max_tokens + resilient parse.
- Entry/Junior roles invisible → query-expansion ("junior/entry level/graduate {title}") surfaces them
  (verified live: junior SWE roles ~6h old returned).
- Session-expiry dead-end → global re-auth modal.

## Current state

- `tsc`, `eslint`, `next build` all clean. Discovery auth gate curl-verified (401, no Adzuna spend, with
  the new `{titles,location}` body). Adzuna freshness + junior-expansion confirmed via live API probe.
- **Feature 11 is code-complete but UNVERIFIED in-browser, and `/imprint` has not been run.** (See DO FIRST.)
- Docs updated this session: `progress-tracker.md` (11/11b/11c/11d blocks + DO-FIRST callout),
  `ui-registry.md` (Find Jobs imprints — hand-written), `library-docs.md` (Adzuna section),
  `architecture.md` (discovery data-flow + api routes), `build-plan.md` (feature 11 as-built note),
  and the `find-jobs-architecture` auto-memory.

## Next session starts with

1. `/imprint` for the Find Jobs components (gate #1).
2. Logged-in eyeball verification of feature 11 (gate #2):
   (a) `/find-jobs` opens populated with the user's roles, newest-first, salary/remote pre-applied;
   (b) "Match results to my resume" right after a fresh search → scores fill, **no 502**;
   (c) Experience = Entry/Junior → re-query surfaces junior roles; (d) the 3 sorts; (e) select-&-bulk-match;
   (f) Session Expired modal → login flow.
3. Then **feature 12 — Job Details Page** (wire real DB job + match data; research card = empty state;
   reuse `MatchScoreBar`). The details page is also where **YoE-based experience gating** belongs (full posting).

## Open questions

- Source column: keep as the multi-source placeholder, or hide until Phase 6/7 adds real sources? (Left as-is.)
- Employment-type filter is best-effort on Adzuna `contract_type` (full/part-time signals often absent) —
  acceptable, or move precise employment filtering server-side later?
- `found_at`: keep for a future Matched/Saved view, else drop the column at build end.
