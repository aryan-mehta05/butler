# Memory — Feature 09 complete (Find Jobs Page — Full UI)

Last updated: 2026-06-26

> Supersedes the 08/08c memory. Features through 08c are committed; **09 (this
> session) is not yet committed** — user commits manually. Full per-feature
> decision log lives in `context/progress-tracker.md`.

## Where the project is

- **Phase 3 started. Feature 09 (Find Jobs Page — Full UI) is complete** —
  `/find-jobs` (was a `ComingSoon` stub) now renders the full `find-jobs.png`
  mockup with **mock data, no logic** (feature-05 playbook).
- **Next: feature 10 — Adzuna Job Discovery**, then 11 (filter/sort/pagination).
- Auth still **client-session** (no `proxy.ts`). `/dashboard` still `ComingSoon`.

## What was built THIS session (feature 09)

All **server components, no client state** (native/uncontrolled inputs + selects,
inert actions). No new deps. Files:

- **`lib/utils.ts`** (new) — `MATCH_THRESHOLD = 70` (was documented in
  code-standards but the file didn't exist) + `matchScoreColor(score)`
  (tier→`bg-*`).
- **`types/index.ts`** — added `Job` + `JobSource` ("search" | "url") display
  types.
- **`components/find-jobs/`** (new dir): `SearchControls.tsx` (Job Title +
  Location search-prefixed inputs + Find Jobs button + green success banner),
  `JobFilters.tsx` (filter input + All Matches + Match Score compact native
  selects), `MatchScoreBar.tsx` (reusable bar + %), `JobsTable.tsx` (`<table>`:
  COMPANY·ROLE·MATCH SCORE·SALARY EST.·SOURCE·DATE FOUND + source badges),
  `JobsPagination.tsx` (footer, Button-based page controls).
- **`app/(protected)/find-jobs/page.tsx`** — server page; `MOCK_JOBS` (6 rows
  from the mockup); page shell `max-w-7xl px-6 py-8 md:px-8` + `sr-only` h1;
  composes the **bespoke table-card shell** (`overflow-hidden rounded-2xl border
  bg-surface shadow-…`) around JobsTable + JobsPagination; "Jobs by Adzuna"
  credit below.

## Decisions made (09)

- **Columns (user's call):** mockup's 5 columns **+ SOURCE badge** (build-plan)
  **+ "Jobs by Adzuna" credit** (project-overview). Mockup omits both; user opted
  in. `source` is in the `Job` type regardless.
- **Match-score bar tiers matched to the MOCKUP and the docs reconciled to it:**
  **≥90 `bg-success` / 80–89 `bg-info` / <80 `bg-warning`** (reproduces 94/96/91
  green, 88/85 blue, 72 orange). This **supersedes** the prior conflicting
  `ui-rules.md` + `ui-tokens.md` rules — both were updated. Centralized in
  `matchScoreColor()`. Distinct from `MATCH_THRESHOLD = 70` (strong-match filter
  cutoff).
- **Source badges:** Search `bg-accent-muted text-accent`; URL
  `bg-surface-secondary text-text-secondary` (added Search row to ui-tokens). All
  mock rows `search`; URL style implemented for 11.
- **Table card = bespoke shell, NOT `<Card>`** (its `p-6` breaks full-width
  header bg + row borders); `overflow-hidden` clips the header bg to rounded
  corners. `MatchScoreBar` uses a data-driven `style={{ width }}` — the one
  allowed inline style.
- **Server-only, no PostHog** — events (`job_search_started`/`job_found`) + real
  interactivity are 10/11.

## Carry-forward facts that still bite (from earlier features)

- **Client-session auth, no server token.** All user-scoped DB/storage runs on
  the authenticated browser client in `lib/*.ts`. `/api/resume/*` routes are
  stateless, unauthenticated cost surfaces. Server-cookie migration deferred —
  but **feature 10's `/api/agent/find` is the first genuinely server-side write**
  (creates `agent_runs`/`jobs` rows), so the server-token problem must be
  solved/decided in 10 (see `architecture.md` Decision checkpoint + memory
  `auth-server-cookie-migration`).
- **GUARDRAIL (memory `agents-read-profile-broadly`):** features 10 (matcher) +
  13 (research) must import `lib/serialize-profile.ts`
  (`serializeProfileForPrompt`) — serialize the WHOLE profile into GPT prompts,
  never cherry-pick columns. User called this "extremely important."
- **Adzuna invariant:** always include `category=it-jobs`; `jobs.source` only
  ever 'search'/'url' (CHECK).
- **Storage has no upsert** → `remove()` then `upload()`. Tailwind is **v4**
  (AGENTS.md says 3.4 — follow the code). No hardcoded hex / raw Tailwind colors
  — tokens only. lucide-react icons; `components/ui/` primitives only.

## Verification status

- `tsc`, `eslint`, `next build` all clean (09); `/find-jobs` prerenders Static
  (confirms server components render without error).
- **Live page needs a logged-in eyeball** — AuthGuard gates it client-side; can't
  render the visuals headless. User confirmed it "looks great" in their own
  session.

## Next session starts with

**Feature 10 — Adzuna Job Discovery.** `POST /api/agent/find` (jobTitle,
location) → Adzuna (`category=it-jobs`, country-detect from location, default
'us') → GPT-4o scores each vs profile (use `serialize-profile.ts`) → write
`agent_runs` + `jobs` rows → return summary. Wire `job_search_started` (client) +
`job_found` (server). Then replace the page's `MOCK_JOBS` + static success
banner/pagination with real data (feature 11 owns filter/sort/pagination).
**First feature needing real server-side writes → resolve the client-session
token gap / server-cookie decision here.**

## Open questions / deferred

- **Server-cookie migration** finally forced (or worked around) in feature 10 for
  agent-route DB writes.
- **Row → job-details navigation** (`/find-jobs/[id]`) is feature 12; rows have
  hover but no link yet.
- **Refactor backlog** (in progress-tracker): extract `components/ui/Popover.tsx`;
  add a `--shadow-card` token (card shadow now copy-pasted in 3 places);
  standardize page max-width on `max-w-7xl`.
- Pop-up blocker on generated-PDF auto-open (06c/08c carryover); pro-summary
  field + `/profile` IA restructure (Phase 8); multi-resume CRUD (Phase 8/9).
