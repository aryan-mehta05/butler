# Architecture

## Stack

| Layer                          | Tool                     | Purpose                                          |
| ------------------------------ | ------------------------ | ------------------------------------------------ |
| Framework                      | Next.js 16 (App Router)  | Full stack framework                             |
| Auth + DB + Storage + Realtime | InsForge                 | Entire backend                                   |
| Cloud browser                  | Browserbase              | Company research — browsing company public pages |
| AI browser control             | Stagehand                | Company page interaction and content extraction  |
| Job Discovery                  | Adzuna API               | Job search and discovery                         |
| AI model                       | OpenAI GPT-4o            | Matching, research synthesis, extraction         |
| Analytics                      | PostHog                  | Event tracking and dashboard charts              |
| PDF generation                 | @react-pdf/renderer      | Resume PDF rendering                             |
| Styling                        | Tailwind CSS + shadcn/ui | UI components and styling                        |
| Language                       | TypeScript strict        | Throughout                                       |

---

## Folder Structure

```
/
├── AGENTS.md
├── context/
│   ├── project-overview.md
│   ├── architecture.md
│   ├── ui-tokens.md
│   ├── ui-rules.md
│   ├── ui-registry.md
│   ├── code-standards.md
│   ├── library-docs.md
│   ├── build-plan.md
│   └── progress-tracker.md
├── app/
│   ├── layout.tsx                          → Root layout, PostHog provider
│   ├── page.tsx                            → Homepage
│   ├── (auth)/                            → Public auth routes (no guard)
│   │   ├── login/
│   │   │   └── page.tsx                   → Login page (Google + GitHub OAuth)
│   │   └── auth/
│   │       └── callback/
│   │           └── page.tsx               → OAuth callback handler (/auth/callback)
│   ├── (protected)/                       → Auth-gated routes
│   │   ├── layout.tsx                      → Wraps all children in <AuthGuard>
│   │   ├── dashboard/
│   │   │   └── page.tsx                   → Main dashboard
│   │   ├── profile/
│   │   │   └── page.tsx                   → Profile form + resume management
│   │   └── find-jobs/
│   │       ├── page.tsx                   → Find Jobs page — search controls + jobs list
│   │       └── [id]/
│   │           └── page.tsx               → Individual job details page
│   └── api/
│       ├── jobs/
│       │   └── search/route.ts            → Ephemeral Adzuna discovery — title+location pool (10b/11c); NO user filters
│       ├── agent/
│       │   ├── match/route.ts             → Opt-in GPT-4o scoring + persist-on-action (10b); replaced the old find/route.ts
│       │   └── research/route.ts          → Trigger company research agent (feature 13, not built yet)
│       ├── resume/
│       │   ├── generate/route.ts          → Generate base resume PDF from profile
│       │   ├── draft/route.ts             → GPT-4o resume draft (ResumeContent) for the generate modal (08)
│       │   └── extract/route.ts           → Extract profile data from uploaded resume PDF
├── agent/
│   ├── adzuna.ts                          → Adzuna API job discovery + GPT-4o scoring
│   ├── research.ts                        → Company research — Browserbase + Stagehand + GPT-4o
│   ├── matcher.ts                         → GPT-4o job matching logic
│   ├── extractor.ts                       → GPT-4o job description extraction + structuring
│   └── types.ts                           → Agent-specific TypeScript types
├── actions/
│   ├── profile.ts                         → Profile save + update
│   └── jobs.ts                            → Job status updates
├── components/
│   ├── ui/                                → shared in-app UI primitives: Button.tsx, Card.tsx, styles.ts (NOT shadcn — project uses its own primitives)
│   ├── auth/
│   │   ├── AuthGuard.tsx                   → Client-side route protection
│   │   └── AuthSpinner.tsx                 → Loading spinner for auth states
│   ├── layout/
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   └── ComingSoon.tsx                  → Minimal placeholder for not-yet-built pages
│   ├── homepage/
│   │   ├── Hero.tsx
│   │   ├── HowItWorks.tsx
│   │   └── Features.tsx
│   ├── dashboard/
│   │   ├── StatsBar.tsx
│   │   ├── RecentActivity.tsx
│   │   └── AnalyticsCharts.tsx
│   ├── profile/
│   │   ├── ProfileForm.tsx
│   │   ├── ConnectedAccounts.tsx          → LinkedIn connect card (UI; integration is Phase 6)
│   │   ├── ResumeUpload.tsx
│   │   ├── ResumeExtractReview.tsx         → per-field extraction review modal (07)
│   │   ├── EntrySection.tsx / EntryCard.tsx / EntryModal.tsx → generic repeated-entry system (07b)
│   │   ├── RoleFields.tsx / ProjectFields.tsx / EducationFields.tsx → entry form bodies (07b)
│   │   └── CompletionIndicator.tsx
│   ├── find-jobs/
│   │   ├── SearchControls.tsx
│   │   ├── JobFilters.tsx
│   │   ├── JobsTable.tsx
│   │   ├── MatchScoreBar.tsx              → reusable match-score bar + % (09; reused by job-details 12)
│   │   └── JobsPagination.tsx
│   └── job-details/
│       ├── JobInfo.tsx
│       ├── MatchScore.tsx
│       ├── JobDescription.tsx
│       ├── CompanyResearch.tsx
│       └── JobActions.tsx
├── lib/
│   ├── insforge-client.ts                 → InsForge browser client instance
│   ├── insforge-server.ts                 → InsForge server client
│   ├── openai.ts                           → Shared OpenAI client (gpt-4o) — server-only
│   ├── resume-extractor.ts                 → Resume PDF → text (pdf-parse v2) → GPT-4o → ExtractedProfile (server-only)
│   ├── browserbase.ts                     → Browserbase session creation + management
│   ├── stagehand.ts                       → Stagehand initialisation with Browserbase session
│   ├── adzuna.ts                          → Adzuna API client
│   ├── posthog-client.ts                  → PostHog browser client
│   ├── posthog-server.ts                  → PostHog server client
│   └── utils.ts                           → Shared utility functions
└── types/
    └── index.ts                           → Global TypeScript types
```

---

## System Boundaries

| Folder        | Owns                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------ |
| `app/`        | Pages and API routes only. No business logic.                                                          |
| `agent/`      | All agent logic. Adzuna discovery, company research, matching, extraction. Nothing here touches React. |
| `actions/`    | Server Actions for UI-triggered mutations only. Profile save, profile update.                          |
| `components/` | UI only. No data fetching logic. No direct DB calls.                                                   |
| `lib/`        | Third party client initialisation and shared utilities only.                                           |
| `types/`      | TypeScript types shared across the project.                                                            |

---

## Data Flow

### UI Mutations (Server Actions)

```
User interaction in component
        ↓
Server Action in actions/
        ↓
InsForge DB write
        ↓
Revalidate or redirect
```

### Job discovery + matching (decoupled, feature 10b; filter model 11c/11d)

The Find Jobs page is a job board: **discovery is ephemeral + cheap, matching is opt-in + the GPT
cost surface.** They are two routes (the old single `app/api/agent/find` was removed → `app/api/jobs/search`
+ `app/api/agent/match`).

```
DISCOVERY (cheap, no GPT, no DB writes — a real job board)
User opens /find-jobs (auto) or clicks Find Jobs / picks an Experience Level
        ↓
POST /api/jobs/search  { titles[], location }   (Bearer auth; lib/adzuna.searchJobsPool)
        ↓
Adzuna URL carries ONLY: what(title) + where(location) + category=it-jobs
   + platform baselines max_days_old=14 & sort_by=date  (NO user filters in the URL — 11c/11d)
        ↓
~150-job POOL (≈3 calls across the user's roles, deduped) → returned whole (ephemeral)
        ↓
ALL filtering / sorting / pagination happen CLIENT-SIDE over the pool in FindJobsView
   (Experience Level is the exception — it RE-QUERIES Adzuna via expandTitles, 11d)

MATCHING (opt-in: toggle, or select-&-match — the only GPT/DB-write path)
User enables "Match to my resume" (or selects rows) — scores the VISIBLE page (≤20)
        ↓
POST /api/agent/match   (Bearer auth, rate-limited; lib/job-matcher.scoreJobs, max_tokens 4000)
        ↓
One batched GPT-4o score of the chosen jobs (≤20) against the whole profile
        ↓
UPSERT those jobs into `jobs` by (user_id, adzuna_id)  — persist-on-action, no dupes
        ↓
agent_runs + agent_logs written; job_found fired; scores returned → merged into the board
```

Persist-on-action keeps the `jobs` table = jobs the user acted on (not every search impression) and
feeds features 12 (details) / 13 (research), which read a persisted job. The hourly per-user rate
limit lives on `/api/agent/match` (the GPT cost), not on discovery. **The Adzuna call never carries a
user filter** (only the title/location + freshness baselines); filtering is purely client-side over the
pool. See `progress-tracker.md` 11c/11d + `library-docs.md` → Adzuna.

### Company Research (API Routes)

```
User clicks Research Company on job details page
        ↓
API route in app/api/agent/research
        ↓
Calls agent/research.ts
        ↓
Single Browserbase session opens with Stagehand
        ↓
Navigates to company homepage + sub pages
        ↓
GPT-4o synthesizes dossier from extracted content
        ↓
Dossier saved to jobs.company_research
        ↓
Page data revalidated
```

### Resume Operations (API Routes)

```
User uploads resume or clicks Generate
        ↓
API route in app/api/resume/
        ↓
GPT-4o processes content
        ↓
@react-pdf/renderer renders PDF buffer
        ↓
New PDF uploaded to InsForge Storage
        ↓
URL saved to profiles table
```

---

## InsForge Database Schema

> **As built (feature 04) — read before writing any query.** All four tables + the private `resumes` bucket are live in InsForge with **RLS enabled**. Two clarifications override the "Notes" column below:
> - **FK targets are `auth.users(id)`, not `profiles`.** Every `user_id` and `profiles.id` → `auth.users(id) ON DELETE CASCADE`. This decouples job/run/log inserts from profile-row existence. `jobs.run_id → agent_runs(id) ON DELETE SET NULL`. The "References profiles" wording below is conceptual (`profiles.id` *is* the auth user id) — the literal FK points at `auth.users`.
> - **RLS keys on `auth.uid()`** (JWT-derived), via four named per-operation policies per table for the `authenticated` role. This is auth-model-agnostic: the client-session ↔ server-owned-cookie migration (see Decision checkpoint) needs **no schema or policy change**. There is no `service_role` — server writes must carry the user's access token. Steadfast layer (tables/columns/FKs/CHECKs) vs swappable layer (policies/trigger/grants/storage paths). DB-enforced CHECKs: `jobs.source`, `agent_runs.status`, `agent_logs.level`. `profiles.updated_at` is trigger-maintained.

### `profiles`

| Column              | Type        | Notes                                        |
| ------------------- | ----------- | -------------------------------------------- |
| id                  | uuid        | References auth.users                        |
| full_name           | text        |                                              |
| email               | text        | Pre-filled from auth                         |
| phone               | text        |                                              |
| location            | text        | City, country                                |
| current_title       | text        | Most recent job title                        |
| experience_level    | text        | junior / mid / senior / lead                 |
| years_experience    | integer     |                                              |
| skills              | text[]      | Array of skill tags                          |
| industries          | text[]      | Industries worked in                         |
| work_experience     | jsonb       | Array of up to 3 roles                       |
| education           | jsonb       | **Array** of education entries (07b: was a single object) — degree, field, institution, year, highlights |
| projects            | jsonb       | Array of projects (07b) — name, technologies, link, bullets |
| leadership          | jsonb       | Array of leadership/volunteering entries (07b) — org, role, dates, bullets |
| job_titles_seeking  | text[]      | Roles they want                              |
| remote_preference   | text        | remote / onsite / hybrid / any               |
| preferred_locations | text[]      | Optional preferred locations                 |
| salary_expectation  | text        | Optional                                     |
| cover_letter_tone   | text        | formal / casual / enthusiastic               |
| linkedin_url        | text        |                                              |
| portfolio_url       | text        |                                              |
| work_authorization  | text        | citizen / permanent_resident / visa_required |
| resume_pdf_url      | text        | Storage **key** of the uploaded resume ({user_id}/resume.pdf) — not a URL (06c) |
| generated_resume_url     | text   | Storage **key** of the latest generated resume (08) |
| generated_resume_content | jsonb  | Editable `ResumeContent` behind the generated resume, so "Edit" reopens it without a fresh draft (08c) |
| is_complete         | boolean     | True when all required fields filled         |
| created_at          | timestamptz |                                              |
| updated_at          | timestamptz |                                              |

### `agent_runs`

| Column             | Type        | Notes                        |
| ------------------ | ----------- | ---------------------------- |
| id                 | uuid        |                              |
| user_id            | uuid        | References profiles          |
| status             | text        | running / completed / failed |
| job_title_searched | text        |                              |
| location_searched  | text        |                              |
| jobs_found         | integer     | Total jobs discovered        |
| started_at         | timestamptz |                              |
| completed_at       | timestamptz |                              |

### `jobs`

| Column             | Type        | Notes                                          |
| ------------------ | ----------- | ---------------------------------------------- |
| id                 | uuid        |                                                |
| run_id             | uuid        | References agent_runs — null if from URL input |
| user_id            | uuid        | References profiles                            |
| source             | text        | search / url                                   |
| adzuna_id          | text        | Adzuna job id — natural dedup key (10b). Unique per user via `(user_id, adzuna_id)` index → matching upserts, never duplicates. Null for url-sourced jobs (NULLs distinct). |
| posted_at          | timestamptz | When the job was POSTED on Adzuna (`created`) — the Date Posted column (10b) |
| source_url         | text        | Original job listing URL                       |
| external_apply_url | text        | Direct company apply URL                       |
| title              | text        |                                                |
| company            | text        |                                                |
| location           | text        |                                                |
| salary             | text        | If available                                   |
| job_type           | text        | fulltime / parttime / contract                 |
| about_role         | text        | 2-3 sentence summary                           |
| responsibilities   | text[]      | Bullet points                                  |
| requirements       | text[]      | Bullet points                                  |
| nice_to_have       | text[]      | Optional                                       |
| benefits           | text[]      | Optional                                       |
| about_company      | text        | Brief company description                      |
| match_score        | integer     | 0-100 scored against main profile              |
| match_reason       | text        | GPT-4o explanation                             |
| matched_skills     | text[]      | Skills user has that match                     |
| missing_skills     | text[]      | Skills user lacks                              |
| company_research   | jsonb       | Company dossier from research agent            |
| found_at           | timestamptz |                                                |

### `agent_logs`

| Column     | Type        | Notes                            |
| ---------- | ----------- | -------------------------------- |
| id         | uuid        |                                  |
| run_id     | uuid        | References agent_runs            |
| user_id    | uuid        | References profiles              |
| message    | text        | Human readable log entry         |
| level      | text        | info / success / warning / error |
| job_id     | uuid        | Optional — related job           |
| created_at | timestamptz |                                  |

---

## InsForge Storage

| Bucket  | Path                                          | Contents                  |
| ------- | --------------------------------------------- | ------------------------- |
| resumes | resumes/{user_id}/resume.pdf                  | Uploaded resume PDF       |
| resumes | resumes/{user_id}/generated-resume.pdf        | Latest generated resume PDF (08) |
| resumes | resumes/{user_id}/generated-resume-{ts}.pdf   | Earlier generated versions kept via "Keep both" (08c) — orphaned until Phase 8/9 multi-resume CRUD discovers them by prefix |

Access: authenticated users only, own files only. The single-resume constraint lives in the **path**, not a column — `generated_resume_url` always points at the newest, so the profile link opens the latest.

---

## Authentication

- Provider: InsForge Auth via the **`@insforge/sdk`** package (NOT `@insforge/ssr` — that package does not exist)
- Methods: Google OAuth, GitHub OAuth (both configured on the backend)
- Model: **client-session**. OAuth uses PKCE with the code verifier stored in browser `sessionStorage`, so the `insforge_code` → token exchange must run in the browser. The SDK auto-detects `insforge_code` on browser client init and exchanges it. InsForge holds the httpOnly refresh cookie on its own domain and refreshes automatically.
- Protected routes: /dashboard, /profile, /find-jobs, /find-jobs/[id]
- Public routes: /, /login, /auth/callback
- Route protection: **client-side `AuthGuard`** (`components/auth/AuthGuard.tsx`), applied to each protected page as it is built. No `middleware.ts`/`proxy.ts` session gating — the full SSR server-owned-cookie model has an undocumented gap for OAuth (the refresh token is never exposed to our server).
- Login page → `signInWithOAuth(provider, { redirectTo: <origin>/auth/callback })`
- Callback page (`/auth/callback`) → SDK completes the exchange, then `getCurrentUser()` → redirect to /dashboard
- On login → redirect to /dashboard
- Session reads use `insforge.auth.getCurrentUser()` (NOT `getUser()`); logout uses `insforge.auth.signOut()`
- **Server-side auth (BUILT, feature 10):** authenticated API/agent routes read `Authorization: Bearer <jwt>` (`bearerFromRequest`), validate it with `verifyUser(token)`, and use `createInsforgeServer(token)` (`createServerClient({ baseUrl, anonKey, accessToken })` from `@insforge/sdk/ssr`) for RLS-as-user reads/writes. Per-request bearer token, no shared server session cookie. See `lib/insforge-server.ts` + the Decision checkpoint's feature-10 resolution.

### Decision checkpoint — client-session vs server-owned cookies

Before building auth, or any feature that gates routes / reads the session on the server, decide first:

> **Does this need a server-readable session cookie?**

- **No** → keep the current **client-session** model: `createClient` browser client, OAuth via `signInWithOAuth`, route protection via the client-side `AuthGuard`. No `proxy.ts`.
- **Yes** (e.g. true SSR-gated routes, server data fetching without threading the access token, or adding email/password sign-in) → migrate to **server-owned cookies** using the steps below.

> **Feature-06 outcome (evaluated + deferred).** Feature 06 needed user-scoped writes and the migration was attempted, then **reversed after reading the installed `@insforge/sdk@1.4.0` source**: for our **browser OAuth (PKCE)** flow the migration can't cleanly capture a session on our domain — the browser client **auto-exchanges** `insforge_code` in its constructor (unconditional, single-use), the exchange leaves the **refresh token as an httpOnly cookie on InsForge's domain** (never ours), and `insforge.auth` exposes **no public token accessor**. So there's no verifiable way (without a deeper, live-tested solution) to hand a token/cookie to our server for OAuth users. **Decision: keep client-session; do user-scoped reads/writes on the authenticated browser client** (via `lib/<feature>.ts` data modules, e.g. `lib/profile.ts`). The migration remains the right answer for **Phase-3 agent API-route writes** (genuinely server-side) and is revisitable as a dedicated spike — the SDK *does* ship `@insforge/sdk/ssr` (`createServerClient`/`createBrowserClient`/`createRefreshAuthRouter`/`updateSession`/`setAuthCookies`); the open problem is purely the OAuth→our-domain handoff.

> **Feature-07 reconfirmation (no public token getter).** Re-verified against `@insforge/sdk@1.4.0` types: `InsForgeClient` exposes only `setAccessToken(token)` (a **setter**) + `getHttpClient()`; `Auth`, `Realtime`, and `HttpClient` all hold `tokenManager`/`userToken` **private**. `TokenManager.getAccessToken()` is public but its instance is never surfaced. So a client can set a token but can't *read* the live one to forward to our server — the OAuth→our-domain handoff remains the blocker. **Consequence:** feature 07's resume-extraction route can't read Storage server-side, so the **client POSTs the PDF bytes** to a stateless route instead. That route is **unauthenticated** (client-session has no server token; `AuthGuard` is client-only) — safe for *data* (it reads no stored data, only bytes the caller already holds) but an open *cost* surface, mitigated by strict input caps. **Route auth** (this route + the Phase-3 agent routes) is the additional driver for the server-cookie migration.

> **Feature-10 resolution — per-request Bearer token authenticates agent routes (no migration needed).** The blockers above are all about the *refresh-token → our-domain* handoff for a persistent server **cookie**. Authenticating a single API call needs less: just the **access token**, per request. Re-verified against `@insforge/sdk@1.4.0` + official docs: after `getCurrentUser()` the browser holds a live access token readable via `insforge.getHttpClient().getHeaders()` (public surface — `getSessionToken()` strips `Bearer `, returns null if it's the anon key). The browser sends `Authorization: Bearer <jwt>`; the route verifies it with `createServerClient({ accessToken }).auth.getCurrentUser()` (→ user or null) and uses that **same** server client for DB writes — `edgeFunctionToken` is placed in the normal `userToken` slot, so calls carry the user JWT and RLS resolves `auth.uid()` as that user. **So genuinely server-side, authenticated agent-route writes ARE achievable under client-session OAuth** — `lib/insforge-server.ts` (`createInsforgeServer`/`verifyUser`/`bearerFromRequest`) + `getSessionToken()`. This is the chosen pattern for all agent/API **route auth + writes** (feature 10 `/api/agent/find`; reuse for 13, and to retrofit the 07/08 cost surfaces). It is **not** the cookie migration: no persistent server session, no `proxy.ts`, no SSR route-gating change, and it sidesteps the OAuth-PKCE refresh-cookie problem entirely (the access token is short-lived and re-fetched per call; no refresh cookie on our domain is needed). **The full server-owned-cookie migration below is now only required for SSR-gated *page* rendering (server-reading the session in a Server Component / `proxy.ts` redirect) and LinkedIn token storage (Phase 6).**

### Migrating to server-owned cookies (future, only if the checkpoint says yes)

Uses `@insforge/sdk/ssr`:

1. `lib/insforge-client.ts` → `createBrowserClient()` (reads `insforge_access_token`, refreshes via `/api/auth/refresh`).
2. `lib/insforge-server.ts` → `createServerClient({ cookies: await cookies() })`.
3. `app/api/auth/refresh/route.ts` → `export const { POST } = createRefreshAuthRouter()`.
4. `proxy.ts` at the repo root (Next 16 renamed `middleware.ts` → `proxy.ts`) → export `proxy(request)` calling `updateSession({ requestCookies, responseCookies })`, then redirect unauthenticated users away from protected paths. Add `config.matcher` excluding `api|_next/static|_next/image` and static files.
5. Cookie-setting sign-in: a Route Handler / Server Action that calls `setAuthCookies(response.cookies, { accessToken, refreshToken })`.
6. Drop the client `AuthGuard` (or keep as defense-in-depth) once `proxy.ts` gates routes.

**OAuth caveat to re-solve at that point:** the OAuth PKCE verifier lives in browser `sessionStorage` and the browser exchange does not hand the refresh token to our server, so landing the httpOnly refresh cookie on our domain needs a deliberate solution — re-investigate the SDK then. After migrating, finish the feature and update all docs (this file, `library-docs.md`, `progress-tracker.md`, `ui-registry.md`) per the build-plan workflow.

---

## InsForge Client Pattern

> **Correction (feature 02):** the SDK is `@insforge/sdk`, not `@insforge/ssr`. The browser client is created with `createClient` and reads `NEXT_PUBLIC_INSFORGE_URL` / `NEXT_PUBLIC_INSFORGE_ANON_KEY`. Auth is client-session (see Authentication above), so there is no Supabase-style `getAll`/`setAll` cookie server client.

```typescript
// lib/insforge-client.ts
// Browser-side — used in client components for auth + data
import { createClient } from "@insforge/sdk";

const baseUrl = process.env.NEXT_PUBLIC_INSFORGE_URL;
const anonKey = process.env.NEXT_PUBLIC_INSFORGE_ANON_KEY;
if (!baseUrl || !anonKey) {
  throw new Error("Missing NEXT_PUBLIC_INSFORGE_URL or NEXT_PUBLIC_INSFORGE_ANON_KEY");
}
export const insforge = createClient({ baseUrl, anonKey });
```

```typescript
// lib/insforge-server.ts  (added when the first server-side feature needs it — Phase 2)
// Server-side — API routes, Server Actions, agent code.
// The user's access token is passed in from the client (Authorization header / action arg).
import { createServerClient } from "@insforge/sdk/ssr";

export function createInsforgeServer(accessToken?: string) {
  return createServerClient({ accessToken });
}
```

---

## Browserbase Session Pattern

```typescript
// Company research session — single session, sequential page visits
const session = await bb.sessions.create({
  projectId: process.env.BROWSERBASE_PROJECT_ID!,
  timeout: 120, // 2 minute session — visits 3-4 pages max
});
```

---

## Job Discovery Pattern

**Adzuna API — job search**

```typescript
const response = await fetch(
  `https://api.adzuna.com/v1/api/jobs/us/search/1?` +
    `app_id=${process.env.ADZUNA_APP_ID}&` +
    `app_key=${process.env.ADZUNA_APP_KEY}&` +
    `what=${encodeURIComponent(jobTitle)}&` +
    `where=${encodeURIComponent(location)}&` +
    `category=it-jobs&` +
    `results_per_page=10&` +
    `content-type=application/json`,
);
const data = await response.json();
// data.results — array of job listings
// Each job: title, company.display_name, location.display_name,
//           salary_min, salary_max, description, redirect_url, created
```

---

## Company Research Pattern

```typescript
// Single session — visits company homepage and sub pages sequentially
const stagehand = new Stagehand({
  env: "BROWSERBASE",
  apiKey: process.env.BROWSERBASE_API_KEY!,
  projectId: process.env.BROWSERBASE_PROJECT_ID!,
  browserbaseSessionID: session.id,
  modelName: "gpt-4o",
  modelClientOptions: { apiKey: process.env.OPENAI_API_KEY! },
});

await stagehand.init();
const page = stagehand.page;

// Clean company name and construct homepage URL
const cleanName = companyName
  .replace(/\s*(Inc\.?|LLC|Ltd\.?|Corp\.?|Co\.?).*$/i, "")
  .trim()
  .toLowerCase()
  .replace(/\s+/g, "");

const homepageUrl = `https://www.${cleanName}.com`;

// Navigate and extract — graceful fallback if page not found
try {
  await page.goto(homepageUrl);
  await page.waitForLoadState("networkidle");
  const content = await stagehand.extract({ instruction: "..." });
} catch (error) {
  // Log and continue — GPT-4o will synthesize from what was found
  await logAgentError(jobId, error);
}

// Always close session when done
await stagehand.close();
```

---

## Invariants

Rules the AI agent must never violate:

- API routes contain no UI logic. Components contain no DB logic.
- Agent code in `/agent` never imports from `/components` or `/actions`.
- Server Actions never call agent functions. Agent functions are only called from API routes.
- All InsForge server-side writes use `createInsforgeServer()` — never the browser client.
- No hardcoded hex values or raw Tailwind color classes in components — use CSS variables from ui-tokens.md.
- Every Stagehand action is wrapped in try/catch. Failures are logged to agent_logs, never thrown to crash the run.
- Company research always returns a dossier — even if browser research fails, GPT-4o synthesizes from company name and job description alone. Never return empty.
- Browserbase sessions are always closed with stagehand.close() when done — never leave sessions open.
- Always scope InsForge queries to the current user_id — never query without a user filter.
- Adzuna API always includes category=it-jobs — never search without this filter.
- jobs.source is always 'search' or 'url' — never any other value.
