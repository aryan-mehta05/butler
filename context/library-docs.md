# Library Docs

Project-specific usage patterns for every third party library in this project. This file only covers how we use each library in this specific project — rules, patterns, and constraints specific to JobPilot.

Read the relevant section before implementing any feature that touches these libraries.

---

## Before Using Any Library

Before implementing any feature that uses a third party library:

1. **Check AGENTS.md** at the project root — it lists every skill installed for this project and how to use them. Skills contain up-to-date API documentation, usage patterns, and best practices specific to this codebase.

2. **Check if an MCP server is configured** for that library. Some tools have MCP servers that give the AI agent direct access to documentation, logs, and debugging tools. If an MCP server is available — use it before falling back to general knowledge.

3. **Read this file** for project-specific patterns that override general library knowledge.

The order of authority is:

```
MCP server (real-time docs) → Skills via AGENTS.md → This file (project rules) → General training knowledge
```

Never rely on general training knowledge alone for library APIs — they change frequently and training data may be outdated.

---

## InsForge

**Check first:** Check AGENTS.md for an installed InsForge skill. If an InsForge MCP server is configured — use it. The skill/MCP will have the latest API patterns.

### Client vs Server

> **Correction (verified against the installed SDK, feature 02):** the package is **`@insforge/sdk`**, not `@insforge/ssr`. Auth is client-session, so the browser client is the primary surface. The Supabase-style `getAll`/`setAll` cookie server client does not exist.

```typescript
// lib/insforge-client.ts — browser context (auth + data)
import { createClient } from "@insforge/sdk";

const baseUrl = process.env.NEXT_PUBLIC_INSFORGE_URL;
const anonKey = process.env.NEXT_PUBLIC_INSFORGE_ANON_KEY;
if (!baseUrl || !anonKey) {
  throw new Error("Missing NEXT_PUBLIC_INSFORGE_URL or NEXT_PUBLIC_INSFORGE_ANON_KEY");
}
export const insforge = createClient({ baseUrl, anonKey });
```

```typescript
// lib/insforge-server.ts — server context (BUILT in feature 10). Per-request
// bearer token, NOT a shared server session cookie. The browser sends its access
// token as `Authorization: Bearer <jwt>`; we build a short-lived server client
// around THAT token, so InsForge resolves auth.uid() from it and RLS treats every
// read/write as the authenticated user. (Verified against @insforge/sdk@1.4.0:
// createServerClient puts the token in the normal userToken slot, so DB calls
// carry the user JWT — not the anon key.)
import { createServerClient } from "@insforge/sdk/ssr";

const baseUrl = process.env.NEXT_PUBLIC_INSFORGE_URL!;
const anonKey = process.env.NEXT_PUBLIC_INSFORGE_ANON_KEY!;

export function createInsforgeServer(accessToken: string) {
  return createServerClient({ baseUrl, anonKey, accessToken });
}

// Auth gate: validate a bearer token (hits InsForge /api/auth/sessions/current)
// and return the verified user, or null → caller returns 401 BEFORE any spend.
export async function verifyUser(accessToken: string) {
  const { data, error } = await createInsforgeServer(accessToken).auth.getCurrentUser();
  return error || !data?.user ? null : { id: data.user.id, email: data.user.email };
}
```

```typescript
// Client side (lib/insforge-client.ts): read the token to send to our routes.
// getCurrentUser() refreshes the in-memory token first; getHeaders() is the only
// public surface that exposes the Authorization header (falls back to the anon
// key, so treat an anon-key match as "not signed in").
export async function getSessionToken(): Promise<string | null> {
  const { data } = await insforge.auth.getCurrentUser();
  if (!data?.user) return null;
  const token = insforge.getHttpClient().getHeaders()["Authorization"]?.replace(/^Bearer\s+/i, "");
  return token && token !== anonKey ? token : null;
}
```

**Rules:**

- Browser client — Client Components, browser-side auth state, realtime subscriptions
- **Server client — authenticated API/agent routes: read the bearer with `bearerFromRequest(req)`, `verifyUser(token)` (→ 401 on null), then `createInsforgeServer(token)` for RLS-as-user reads/writes. The verified `user.id` is authoritative — never trust a `userId` from the request body.** This per-request bearer pattern is the chosen path for agent-route writes; it is NOT the server-owned-cookie + `proxy.ts` migration (still deferred, only for SSR-gated pages + LinkedIn token storage). See `architecture.md` Decision checkpoint.
- This **supersedes** the earlier "user-scoped writes can only run on the browser client" note for *authenticated routes* — that remains true only for routes that don't receive a token (the feature-07/08 cost surfaces, until retrofitted).
- Always scope every query to `user_id` (and rely on RLS as the real boundary)

---

### Auth

```typescript
// Client context (Client Component) — read the current user
const { data, error } = await insforge.auth.getCurrentUser(); // NOT getUser()
if (!data?.user) router.replace("/login");

// Start OAuth (Google / GitHub)
await insforge.auth.signInWithOAuth("google", {
  redirectTo: `${window.location.origin}/auth/callback`,
});

// Log out
await insforge.auth.signOut();
```

The `/auth/callback` page is where the SDK completes the OAuth code exchange (it auto-detects `insforge_code` on init). Protect pages with the client-side `AuthGuard` component.

---

### DB Queries

> **The DB API is `insforge.database.from(...)`** (verified against the installed `@insforge/sdk@1.4.0` — there is no top-level `insforge.from`). The query builder is the standard PostgREST builder, so `.select/.insert/.update/.delete/.upsert/.eq/.in/.order/.range/.single/.maybeSingle` are all available.

```typescript
// Read
const { data, error } = await insforge.database
  .from("jobs")
  .select("*")
  .eq("user_id", user.id)
  .order("found_at", { ascending: false });

// Insert
const { data, error } = await insforge.database
  .from("jobs")
  .insert({ user_id: user.id, title, company, match_score })
  .select()
  .single();

// Upsert (lazy-created rows keyed on a unique column, e.g. profiles.id)
const { error } = await insforge.database
  .from("profiles")
  .upsert(row, { onConflict: "id" });

// Update
const { error } = await insforge.database
  .from("jobs")
  .update({ company_research: dossier })
  .eq("id", jobId)
  .eq("user_id", user.id); // always scope to user
```

**Rules:**

- API is `insforge.database.from(...)` — never `insforge.from(...)`
- Always scope queries to `user_id` — never query without user filter
- Always handle the `error` return — never assume success
- Use `.single()` when expecting exactly one row, `.maybeSingle()` when it may be absent (returns `null`, no error)
- **User-scoped reads/writes currently run on the browser client** (client-session; no server token) — wrap them in a `lib/<feature>.ts` data module, not in components. See `lib/profile.ts` (feature 06).

---

### Schema & RLS (live since feature 04)

All four tables (`profiles`, `agent_runs`, `jobs`, `agent_logs`) and the private `resumes` bucket exist in InsForge. **RLS is on** — the DB enforces ownership; app-level `user_id` filtering is correctness/clarity, not the security boundary.

- **Identity:** RLS keys on `auth.uid()` (= `auth.jwt()->>'sub'`). This is purely JWT-derived, so it works identically under the current client-session model and any future server-owned-cookie migration — **the schema and policies do not change** when auth's storage mechanism changes. Tables/columns/FKs/CHECKs are the steadfast layer; RLS policies, the `updated_at` trigger, and grants are independently replaceable objects.
- **Policies:** four named per-operation policies per table (`*_select_own` / `_insert_own` / `_update_own` / `_delete_own`) for the `authenticated` role. `profiles` matches on `id = auth.uid()`; the others on `user_id = auth.uid()`.
- **No `service_role`** exists in this instance (only `anon` / `authenticated`). A tokenless server client cannot satisfy `auth.uid()` and its writes are rejected by RLS. **Feature-06 finding:** under our client-session OAuth flow the SDK exposes no server-readable token and no public client token accessor, so **user-scoped writes run on the authenticated browser client** (RLS resolves `auth.uid()` from the live session). True server-side writes wait on the server-owned-cookie migration (deferred — see `architecture.md`). Admin DDL goes through the `run-raw-sql` MCP tool only.
- **FK targets:** `profiles.id` and every `user_id` → `auth.users(id) ON DELETE CASCADE`. `jobs.run_id → agent_runs(id) ON DELETE SET NULL` (nullable — url-sourced jobs have no run). Inserting a job/run does **not** require a `profiles` row to exist first.
- **CHECK constraints (DB-enforced):** `jobs.source ∈ ('search','url')`, `agent_runs.status ∈ ('running','completed','failed')`, `agent_logs.level ∈ ('info','success','warning','error')`. Profile enums are free text — validate in app code.
- `profiles.updated_at` is auto-maintained by a BEFORE UPDATE trigger — do not set it manually. The profile row is created lazily on first save (feature 06).
- Array columns default to `'{}'` and `work_experience`/`education` to `'[]'`/`'{}'` — never null; safe to read without null guards.

---

### Storage

> **The `resumes` bucket is PRIVATE (`isPublic: false`, created in feature 04).** It is not world-readable, so `getPublicUrl()` does **not** return an accessible link. Reads go through the authenticated `download(path)` (returns a Blob) using the same user's session. Isolation is enforced by the `{user_id}/` path convention in app code.
>
> **Correction (feature 06): `upload(path, file)` takes NO options — there is no `upsert`, `contentType`, etc.**, and same-key uploads **auto-rename** on the backend. To overwrite at a fixed path (the base resume), **`remove(path)` first, then `upload(path, file)`**. `upload` returns `{ data: { key, bucket, url, size, uploadedAt, mimeType } }`.
>
> **Correction (feature 06c): store the deterministic KEY, not the returned `url`.** For a private bucket the returned `url` is not a usable link (and is fragile across overwrites — it carries a `?v=` hash). We persist the storage **key** (`{user_id}/resume.pdf`) in `profiles.resume_pdf_url` (column name kept for now; it holds a key). Existence checks, the dropzone label, and preview all key off this. `download(key)` round-trips against the same path.

```typescript
// Overwrite at a deterministic path: remove then upload (no upsert option)
const path = `${userId}/resume.pdf`;
const bucket = insforge.storage.from("resumes");
await bucket.remove(path); // ignore error if absent
const { data, error } = await bucket.upload(path, file); // file: File | Blob
// resume_pdf_url ← path  (the KEY — never data.url, which is unusable for a private bucket)

// Preview / read back: authenticated download → Blob → object URL → new tab
const { data: blob, error: dlErr } = await bucket.download(path);
const objectUrl = URL.createObjectURL(
  new Blob([blob], { type: "application/pdf" }), // re-type so the browser renders inline
);
window.open(objectUrl, "_blank", "noopener,noreferrer");
setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000); // keep alive for the new tab, then revoke
```

`lib/profile.ts` wraps these: `saveProfile` stores the key, `downloadResume(key)` returns a PDF-typed Blob for the client to open.

**Storage paths:**

- Base resume: `resumes/{user_id}/resume.pdf` — this deterministic path is the actual single-resume constraint (not the column). Future multi-resume → a `resumes` table (rows, not a jsonb array) + `{user_id}/{resume_id}.pdf`.

**Rules:**

- `upload(path, file)` has no options — to overwrite, `remove()` then `upload()` (never rely on a non-existent `upsert`)
- Bucket is private — never assume a public URL; serve via authenticated `download()` → Blob → object URL (client-side preview works on the live session; **`pdf-parse` in feature 07 still needs the bytes server-side**, which is the known client-session gap)
- Save the deterministic **key** (the path) back to the DB after upload — never `data.url`
- Never write files to disk — upload the `File`/`Blob` directly
- Isolation is the `{user_id}/` path + RLS-protected DB reference — never list/serve another user's path

---

## Adzuna API

**Check first:** Check AGENTS.md for an installed Adzuna skill. If none exists — use this file and the official Adzuna API docs.

### Job Search (feature 11c — title+location only, client-side filtering over a pool)

> **Reality (11c — supersedes 10b/11):** the Adzuna URL carries **ONLY the job title + location** (+ the
> fixed `category=it-jobs` product scope). **No filter or sort goes in the URL.** Discovery fetches a
> **~150-job pool** (`searchJobsPool`, ≈3 calls across the user's roles), and **every user-facing filter,
> sort, and pagination is applied CLIENT-SIDE** over that pool in `FindJobsView` — nothing re-queries
> Adzuna except changing the title/location. `searchJobs` is the single-page fetch; `searchJobsPool`
> builds the multi-title pool. `toDiscoveredJob` maps a raw `AdzunaJob` → the flat `DiscoveredJob`.

```typescript
// lib/adzuna.ts (server-only)
export type SearchFilters = {
  jobTitle: string; location: string; country?: AdzunaCountry;
  page?: number;            // default 1 → /search/{page}
  resultsPerPage?: number;  // default 50
};

export async function searchJobs(f: SearchFilters): Promise<{ jobs: DiscoveredJob[]; count: number }> {
  const params = new URLSearchParams({
    app_id: process.env.ADZUNA_APP_ID!, app_key: process.env.ADZUNA_APP_KEY!,
    what: f.jobTitle, category: "it-jobs", // always (product scope, NOT a user filter)
    results_per_page: String(f.resultsPerPage ?? 50),
    "content-type": "application/json",
  });
  if (f.location.trim()) params.set("where", f.location.trim());   // omit when empty — NO other params
  const res = await fetch(
    `https://api.adzuna.com/v1/api/jobs/${f.country ?? "us"}/search/${Math.max(1, f.page ?? 1)}?${params}`,
  );
  if (!res.ok) throw new Error(`Adzuna API error: ${res.status}`);
  const data = await res.json();
  return { jobs: (data.results ?? []).map(toDiscoveredJob), count: data.count ?? 0 };
}

// Build the ~150-job client pool across the user's roles (≈3-call budget).
export async function searchJobsPool(
  titles: string[], location: string, country: AdzunaCountry,
): Promise<{ jobs: DiscoveredJob[]; count: number }> { /* cap 3 titles, pagesPerTitle = floor(3/n),
  fetch each page, merge + dedupe by adzunaId, trim to 150; count = pool size */ }
```

**No user-facing filters in the URL.** The Adzuna call carries `what` (title) + `where` (location,
omitted when empty) + `category=it-jobs`, plus two **platform freshness baselines** (NOT user filters):
**`max_days_old=14`** and **`sort_by=date`** — the platform is about the latest openings, and Adzuna's
default relevance sort buries hours-old postings (verified: relevance newest ≈20h+, `sort_by=date` ≈4h).
**All user-facing filtering/sorting/pagination is client-side** in `FindJobsView`
(`filterAndSort(pool, scores, filters, primaryTitle)`): text, employment (`contract_type`, best-effort),
min-salary (parsed, keeps unpriced), date posted (`createdAt`), remote, exclude keywords, match tier, and
sort — **Newest** (default, by `created`), **Most relevant** (client title-match heuristic), **Highest
salary**. `count` = pool size (client paginates, `PER_PAGE=20`).

**Experience Level shapes the QUERY, not a client filter (11d).** Adzuna's search `description` is a
**500-char intro snippet with no YoE** (probe: 0/15), and there's no seniority filter — so a title-keyword
filter was unreliable (entry/junior never showed). Selecting an Experience Level **re-queries** Adzuna via
`expandTitles(baseTitles, level)` (junior→"junior/entry level/graduate {title}", senior→"senior/staff/lead
{title}", etc.); "any" = the base multi-role titles. True YoE-based gating is deferred to the **job-details
page** (Phase 12/13), where the full posting is fetched. Distance + title-only filters were removed.

### Response Shape

Each Adzuna job result contains:

```typescript
type AdzunaJob = {
  id: string;
  title: string;
  company: { display_name: string };
  location: { display_name: string };
  description: string; // snippet only — not full description
  redirect_url: string; // Adzuna tracking URL → redirects to actual job
  salary_min?: number;
  salary_max?: number;
  salary_is_predicted: "0" | "1"; // "1" means salary is estimated
  contract_type?: string;
  created: string; // ISO date string
  category: { tag: string; label: string };
};
```

### Saving Jobs to DB — persist-on-action (10b)

> **Reality (10b): discovery does NOT save jobs.** A job is written only when the user **matches** it
> (later: opens details / researches), in **`POST /api/agent/match`**, via **upsert keyed on
> `(user_id, adzuna_id)`** so re-matching the same job updates it instead of duplicating. Store
> `adzuna_id` (the dedup key) and `posted_at` (Adzuna `created` → the Date Posted column).

```typescript
// In the match route, after scoreJobs(...), upsert the chosen DiscoveredJobs:
const rows = discovered.map((j, i) => ({
  user_id: user.id, run_id: runId,
  adzuna_id: j.adzunaId,                 // natural dedup key
  source: "search",                      // always 'search' for Adzuna jobs
  source_url: j.sourceUrl, external_apply_url: j.sourceUrl,
  title: j.title, company: j.company, location: j.location,
  salary: j.salary, job_type: j.jobType || "fulltime",
  about_role: j.aboutRole,               // Adzuna snippet
  posted_at: j.createdAt,                // Adzuna `created` (Date Posted)
  match_score: scored[i].matchScore, match_reason: scored[i].matchReason,
  matched_skills: scored[i].matchedSkills, missing_skills: scored[i].missingSkills,
  found_at: new Date().toISOString(),
}));
await db.database.from("jobs").upsert(rows, { onConflict: "user_id,adzuna_id" }).select(...);
```

**Rules:**

- Always include `category=it-jobs` — never search Adzuna without this filter
- Never pass `where` if location is empty — omit the parameter entirely
- `source` is always `'search'` for Adzuna jobs — never any other value
- **Discovery (`/api/jobs/search`) never writes the DB and never calls GPT** — it's ephemeral; only
  **matching (`/api/agent/match`)** persists (upsert by `user_id,adzuna_id`) + scores. Rate-limit the
  match route (GPT cost), not discovery.
- The matcher (`lib/job-matcher.scoreJobs`) takes a flat `ScorableJob` ({title, company, location,
  description}), not Adzuna's nested shape — `aboutRole` → `description`.
- `salary_is_predicted: "1"` means Adzuna estimated the salary — this is normal
- Adzuna description is a snippet — GPT-4o scores from it, not a full description
- Default country to `'us'` — support `gb`, `au`, `ca` as alternatives

---

## Browserbase

**Check first:** Check AGENTS.md for an installed Browserbase skill. If a Browserbase MCP server is configured — use it. The skill/MCP will have the latest session management and API patterns.

### Session Creation — Company Research

```typescript
import Browserbase from "@browserbasehq/sdk";

const bb = new Browserbase({ apiKey: process.env.BROWSERBASE_API_KEY! });

// Single session for company research — sequential page visits
const session = await bb.sessions.create({
  projectId: process.env.BROWSERBASE_PROJECT_ID!,
  timeout: 120, // 2 minute session — visits 3-4 pages max
});
```

**Important — Browserbase runs independently from your Next.js server:**
Browserbase sessions run on Browserbase's cloud infrastructure, not inside your Next.js API route. The API route triggers the Browserbase session and returns a response while the session continues running independently on Browserbase's platform. Do not add `maxDuration` or any timeout configuration to Next.js API routes to accommodate Browserbase session length.

**Rules:**

- Always use single sessions — never parallel sessions (free plan limit)
- Session timeout is 120 seconds — sufficient for 3-4 page visits
- Always end sessions cleanly — call stagehand.close() when done
- Project ID always from `process.env.BROWSERBASE_PROJECT_ID` — never hardcode
- Browserbase client lives in `lib/browserbase.ts` — always import from there

---

## Stagehand

**Check first:** Check AGENTS.md for an installed Stagehand skill. If a Stagehand MCP server is configured — use it. The skill/MCP will have the latest act() and extract() patterns.

### Initialisation

```typescript
import { Stagehand } from "@browserbasehq/stagehand";

const stagehand = new Stagehand({
  env: "BROWSERBASE",
  apiKey: process.env.BROWSERBASE_API_KEY!,
  projectId: process.env.BROWSERBASE_PROJECT_ID!,
  browserbaseSessionID: session.id,
  model: { modelName: "openai/gpt-4o", apiKey: process.env.OPENAI_API_KEY! },
  disablePino: true,
});

await stagehand.init();
const page = stagehand.context.activePage()!;
```

### extract()

```typescript
import { z } from "zod";

const result = await stagehand.extract({
  instruction:
    "Extract the company overview, main product description, and any technology mentions from this page.",
  schema: z.object({
    companyOverview: z.string().optional(),
    mainProduct: z.string().optional(),
    techMentions: z.array(z.string()).optional(),
    navLinks: z
      .array(
        z.object({
          label: z.string(),
          url: z.string(),
        }),
      )
      .optional(),
  }),
});
```

### act()

```typescript
// Always wrap in try/catch
try {
  await stagehand.act({
    action: "Click the About link in the navigation",
  });
} catch (error) {
  await logAgentError(jobId, null, error);
}
```

## Company Research Section

Replace the existing Stagehand "Company Research Pattern" section in library-docs.md with this:

---

### Company Research Pattern

Three-step process: homepage extraction → sub-page extraction → GPT-4o synthesis.
Job description and user profile come from DB — never re-fetch what you already have.
Browser's only job is the company website.

```typescript
// Step 1 — Homepage extraction
const homepageData = await stagehand.extract({
  instruction:
    "This is a company's homepage. Capture what the company actually does, who it's for, and any concrete signals (funding, customers, scale, mission, recent launches). Then find the internal links most worth visiting to research them as an employer.",
  schema: z.object({
    oneLiner: z.string().describe("What the company does in one sentence"),
    productSummary: z
      .string()
      .describe("What they build/sell and who it's for"),
    signals: z
      .array(z.string())
      .describe("Funding, notable customers, scale, mission, recent news"),
    pageLinks: z
      .array(
        z.object({
          url: z.string(),
          kind: z.enum([
            "about",
            "careers",
            "blog",
            "engineering",
            "product",
            "team",
            "other",
          ]),
        }),
      )
      .describe("Internal links worth visiting"),
  }),
});

// If oneLiner and productSummary are empty — wrong site or parked domain
// Skip to synthesis with job description and profile only
if (!homepageData.oneLiner && !homepageData.productSummary) {
  await stagehand.close();
  // proceed to synthesis with empty companyResearch
}

// Step 2 — Sub-page extraction (max 3, prefer about/blog/engineering/product over careers)
const subPageData = await stagehand.extract({
  instruction:
    "Extract substance that helps a candidate understand this company before applying: what they do, their values and how they work, the specific technologies and tools they use, notable projects or customers, and how the team operates. Ignore nav, footers, cookie banners, and generic marketing copy.",
  schema: z.object({
    keyPoints: z.array(z.string()),
    technologies: z
      .array(z.string())
      .describe("Specific languages, frameworks, tools, platforms"),
    valuesOrCulture: z
      .array(z.string())
      .describe("Stated values, working style, team norms"),
    notable: z
      .array(z.string())
      .describe("Customers, funding, scale, projects, awards"),
  }),
});

// Step 3 — GPT-4o synthesis (after browser closes)
// Feed three data sources: company research + job from DB + profile from DB
const systemPrompt = `You are a sharp career strategist preparing a candidate to apply for a specific role. You are given (a) research collected from the company's own website, (b) the job posting, and (c) the candidate's profile. Produce a concise, concrete briefing that gives this specific candidate an edge for this specific role.

Rules:
- Ground every company claim in the provided research or job posting. Never invent funding, customers, headcount, or facts. If research was thin, infer carefully from the job posting and say what's inferred.
- Be specific to THIS candidate. Connect their actual skills and past work to this company's stack, product, and values. No generic advice that would apply to anyone.
- Turn the candidate's missing skills into a strategy: how to frame the gap honestly and what adjacent experience to lean on.
- Talking points and questions must reference real things from the research, the kind of detail that signals the candidate did their homework.
- Keep every item tight: one or two sentences. No fluff.

Return ONLY valid JSON matching this shape:
{
  "companyOverview": string,
  "techStack": string[],
  "culture": string[],
  "whyThisRole": string,
  "yourEdge": string[],
  "gapsToAddress": string[],
  "smartQuestions": string[],
  "interviewPrep": string[],
  "sources": string[]
}`;

const userPrompt = `COMPANY RESEARCH (from their website):
${JSON.stringify(companyResearch)}

JOB POSTING:
Title: ${job.title}
Company: ${job.company}
Description: ${job.description}
Matched skills (already computed): ${job.matched_skills.join(", ")}
Missing skills (already computed): ${job.missing_skills.join(", ")}

CANDIDATE PROFILE:
Current title: ${profile.current_title}
Experience: ${profile.years_experience} years, level ${profile.experience_level}
Skills: ${profile.skills.join(", ")}
Work history: ${JSON.stringify(profile.work_experience)}`;

const response = await openai.chat.completions.create({
  model: "gpt-4o",
  response_format: { type: "json_object" },
  temperature: 0.4,
  messages: [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ],
});
```

**Dossier fields:**

| Field           | Type     | Purpose                                             |
| --------------- | -------- | --------------------------------------------------- |
| companyOverview | string   | What the company does                               |
| techStack       | string[] | Technologies they use                               |
| culture         | string[] | Values and working style                            |
| whyThisRole     | string   | Why this role exists                                |
| yourEdge        | string[] | Specific links between THIS candidate and this role |
| gapsToAddress   | string[] | Missing skills reframed as strategy                 |
| smartQuestions  | string[] | Questions that show real research                   |
| interviewPrep   | string[] | Topics to prepare for this role                     |
| sources         | string[] | Pages the company info came from                    |

**Rules:**

- Always use `extract()` with a Zod schema — never parse raw HTML or use regex
- Always wrap every `act()` and `extract()` in try/catch
- Always call `await stagehand.close()` when done — ends the Browserbase session
- Model is always `gpt-4o` — never use other models
- Temperature is `0.4` for synthesis — grounded but flexible enough to make real connections
- Max 3 sub-pages — never exceed this on free plan
- Always close session in finally block — never leave sessions open even if research fails
- Job description and profile always come from DB — never re-fetch via browser
- If browser research returns empty — still run synthesis with job + profile only
- yourEdge, gapsToAddress, and smartQuestions are the most valuable fields — never skip them

## OpenAI GPT-4o

**Check first:** Check AGENTS.md for an installed OpenAI skill. The skill will have the latest API patterns and model capabilities.

> **Client lives in `lib/openai.ts` (feature 07)** — `export const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! })` + `export const GPT_MODEL = "gpt-4o"`. Server-only; import it rather than `new OpenAI(...)` inline. This is OpenAI **direct** (architecture mandate) — not the InsForge/OpenRouter `baseURL` from AGENTS.md's BaaS boilerplate.

### Structured JSON Response

```typescript
import { GPT_MODEL, openai } from "@/lib/openai";

const response = await openai.chat.completions.create({
  model: "gpt-4o",
  response_format: { type: "json_object" },
  temperature: 0.3,
  messages: [
    {
      role: "system",
      content: "You are a job matching assistant. Return only valid JSON.",
    },
    {
      role: "user",
      content: `Your prompt here`,
    },
  ],
});

const result = JSON.parse(response.choices[0].message.content!);
```

**Temperature settings:**

- `0.3` — matching, scoring, extraction, research synthesis — deterministic results
- `0.7` — resume generation — natural variation

**Max tokens:**

- Job matching + scoring: `300`
- Company research synthesis: `800`
- Resume generation: `1000`
- Profile extraction from resume: `800`

**Rules:**

- Model string is always `'gpt-4o'` — never use other model names
- Always use `response_format: { type: 'json_object' }` for structured data
- Always parse `response.choices[0].message.content` as string — even with json_object it returns a string
- Always validate parsed JSON before using — wrap in try/catch
- Match threshold is always `MATCH_THRESHOLD` from `lib/utils.ts` — never hardcode 70
- Company research synthesis must always return a complete dossier — never return empty even if browser research failed

---

## PostHog

**Check first:** Check AGENTS.md for an installed PostHog skill. If a PostHog MCP server is configured — use it. The skill/MCP will have the latest client and server patterns.

> **Reality (feature 03, set up via the PostHog wizard + the `integration-nextjs-app-router` skill):** init lives in **`instrumentation-client.ts`** (the Next.js 15.3+ client-instrumentation hook), **not** a `lib/posthog-client.ts` imported into the root layout. The browser token env var is **`NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`** (not `NEXT_PUBLIC_POSTHOG_KEY`). All ingestion is sent through a **reverse proxy** at `/ingest` (rewrites in `next.config.ts`, destination from `NEXT_PUBLIC_POSTHOG_HOST`) so ad-blockers don't drop events. Two event homes: **`lib/analytics.ts`** (client, posthog-js) and **`lib/posthog-server.ts`** (server, posthog-node). Components/handlers call the typed helpers there — never `posthog.capture()` inline.

### Client Setup (Browser) — `instrumentation-client.ts`

```typescript
import posthog from "posthog-js";

posthog.init(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN!, {
  api_host: "/ingest", // reverse proxy → NEXT_PUBLIC_POSTHOG_HOST
  ui_host: "https://us.posthog.com",
  defaults: "2026-01-30", // enables autocapture + pageview/pageleave
  capture_exceptions: true,
});
```

Client events go through typed helpers in `lib/analytics.ts`:

```typescript
import { trackJobSearchStarted } from "@/lib/analytics";
trackJobSearchStarted(jobTitle, location); // no userId — see rule below
```

### Server Setup — `lib/posthog-server.ts`

Server events (agent runs, Server Actions) go through typed helpers there, which use a `posthog-node` client with `flushAt: 1` / `flushInterval: 0` and always `await shutdown()`:

```typescript
import { trackJobFound } from "@/lib/posthog-server";
await trackJobFound(userId, "search", score); // userId is required server-side
```

**Rules:**

- Never call `posthog.capture()` inline — add/extend a typed helper in `lib/analytics.ts` (client) or `lib/posthog-server.ts` (server)
- **`userId` on the client:** do **not** pass it — `posthog.identify(userId, …)` in `AuthProvider` already sets `distinct_id`, so every client event is attributed automatically
- **`userId` on the server:** there is no `identify` context, so server helpers pass the id as **both** `distinctId` and a `userId` property
- Server client always uses `flushAt: 1` + `flushInterval: 0`, and helpers always `await posthog.shutdown()` — events are lost without it
- Which side fires which event: `job_search_started` is client (Find Jobs button); `job_found`, `profile_completed`, `company_researched` are server (agent / Server Action)
- Event names must match exactly the table in `code-standards.md`
- `posthog.identify()` after login and `posthog.reset()` on logout stay as direct lifecycle calls (in `AuthProvider` / `SignOutButton`) — they are not events

---

## @react-pdf/renderer

**Check first:** Check AGENTS.md for an installed react-pdf skill. PDF generation APIs can differ from general training knowledge.

> **Reality (feature 08):** the renderer lives in `lib/resume-pdf.tsx` (`import "server-only"`, exports `renderResumePdf(content): Promise<Buffer>` via `renderToBuffer`). It is **external** — `serverExternalPackages: ["pdf-parse","pdfjs-dist","@react-pdf/renderer"]` in `next.config.ts` (pdfkit/fontkit read packaged font data; don't bundle them) — and the generate route is `runtime="nodejs"`. The route **returns the raw PDF bytes**, it does NOT upload them: under client-session auth the server has no token and RLS rejects tokenless Storage/DB writes, so the **browser** (`lib/resume-generator.ts`) uploads + persists the key (same pattern as the extract route). The snippet below's `upload(path, buffer, { contentType, upsert: true })` and "save public URL" are **WRONG for this SDK** — see the corrected storage + rules below.
>
> **Fonts:** the built-in **Helvetica** family is sufficient — `fontFamily: "Helvetica-Bold"` / `"Helvetica-Oblique"` give real bold/italic faces with no `Font.register` (avoids server-side font-asset bundling). **Layout gotcha:** `flex: 1` on a left-side text only behaves inside a row (`flexDirection:"row"` + `justifyContent:"space-between"` for right-aligned dates); reusing a `flex:1` style in a column container collapses the box and overlaps siblings.

### Resume PDF Generation

```typescript
import { renderToBuffer } from '@react-pdf/renderer'
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'

const styles = StyleSheet.create({
  page: { padding: 30, fontFamily: 'Helvetica' },
  section: { marginBottom: 10 },
  heading: { fontSize: 14, fontWeight: 'bold' },
  text: { fontSize: 10 },
})

const ResumePDF = ({ profile }: { profile: Profile }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      <View style={styles.section}>
        <Text style={styles.heading}>{profile.fullName}</Text>
        <Text style={styles.text}>{profile.email}</Text>
      </View>
    </Page>
  </Document>
)

// Generate buffer (server, in lib/resume-pdf.tsx)
const buffer = await renderToBuffer(<ResumePDF profile={profile} />)
// The route returns these bytes; it does NOT upload (see Reality note above).

// CORRECT storage (browser, lib/resume-generator.ts) — remove-then-upload a
// Blob, no upsert option, persist the KEY (private bucket → url is unusable):
const path = `${userId}/generated-resume.pdf`
const bucket = insforge.storage.from('resumes')
await bucket.remove(path)
await bucket.upload(path, new Blob([bytes], { type: 'application/pdf' }))
await insforge.database
  .from('profiles')
  .update({ generated_resume_url: path })
  .eq('id', userId)
```

**Supported CSS properties:**
Only use these — others are silently ignored:
`padding, margin, fontSize, color, fontFamily, flexDirection, alignItems, justifyContent, borderRadius, width, height, fontWeight, textAlign, lineHeight`

**Rules:**

- Server-side only — never import in client components (`import "server-only"` at top)
- Always use `renderToBuffer` — not `renderToStream` or `PDFDownloadLink`
- PDF generation only in `app/api/resume/` routes; `runtime = "nodejs"`; add `@react-pdf/renderer` to `serverExternalPackages`
- The route returns the PDF **bytes**; the **browser** uploads them (client-session auth — server can't write Storage). Never write to disk.
- Save the deterministic **storage key** to DB (`generated_resume_url`), not a public URL — the `resumes` bucket is private (its returned url is unusable). Remove-then-upload a `Blob` (no `upsert`).

---

## pdf-parse

**Check first:** Check AGENTS.md for an installed pdf-parse skill.

> **Correction (feature 07): the installed package is `pdf-parse@2.x`, NOT the classic v1.** The v1 `import pdf from "pdf-parse"; await pdf(buffer)` callable AND the `pdf-parse/lib/pdf-parse.js` debug-import workaround are **wrong for this version** — v2 has neither bug nor that path. v2 is a **class** built on `pdfjs-dist`. Do **not** install `@types/pdf-parse` — it's the v1 stub and conflicts; v2 ships its own types.
>
> **Next.js:** `pdf-parse` (via `pdfjs-dist`) reads worker/font assets at runtime, so it must be external — `serverExternalPackages: ["pdf-parse", "pdfjs-dist"]` in `next.config.ts`. It is **Node-only** — the route must be `export const runtime = "nodejs"` (not edge).

### Extract Text from a PDF Buffer (v2 API)

```typescript
import { PDFParse } from "pdf-parse";

const parser = new PDFParse({ data: new Uint8Array(buffer) }); // Buffer/Uint8Array
try {
  const result = await parser.getText();
  const text = result.text; // raw text (includes "-- N of M --" page markers)
} finally {
  await parser.destroy(); // always release the pdfjs document
}
```

`lib/resume-extractor.ts` (server-only, feature 07) wraps this: parse → guard empty/short text → GPT-4o → server-side coerce/validate into `ExtractedProfile`.

**Rules:**

- Server-side only — `import "server-only"` at the top of the module; never import in a client component
- v2 is `new PDFParse({ data }).getText()` → `{ text }` then `destroy()` — never the v1 `pdf(buffer)` call
- Always handle parse errors — image-only/scanned PDFs return little or no text
- If extracted text is empty or very short — return: "Could not extract text from this PDF. Please try a different file."

### Resume Extraction Route Pattern (client-session)

Under client-session auth the extract route can't read Storage itself (no server-readable token — see InsForge → Storage). So the **client sends the PDF bytes**; the route is stateless (bytes in → JSON out, no DB/token):

```typescript
// Client (lib/profile.ts) — staged File directly, or stored resume via download(key)
const blob = stagedFile ?? (await downloadResume(key)).blob;
const body = new FormData();
body.append("resume", blob, "resume.pdf");
const { data, error } = await fetch("/api/resume/extract", {
  method: "POST",
  body,
}).then((r) => r.json());
```

```typescript
// Route (app/api/resume/extract/route.ts)
export const runtime = "nodejs";
export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("resume");
  // validate: instanceof File, type === "application/pdf", 0 < size <= 5MB
  const buffer = Buffer.from(await (file as File).arrayBuffer());
  return Response.json(await extractProfileFromPdf(buffer));
}
```

**Rules:**

- The route is **unauthenticated** (client-session has no server token; `AuthGuard` is client-only). It exposes **no stored data** — it only processes bytes the caller already holds — so the risk is **cost/abuse, not data**. Bound it: PDF-only, ≤5MB, truncate text (~15k chars), cap GPT `max_tokens`. Proper route auth waits on the Phase-3 server-cookie migration.
- Coerce/validate the model's JSON **server-side** before returning — drop invalid enum values (against `lib/options`), filter unknown industries, cap roles — so the client only merges trusted values.

---

## libphonenumber-js

Used by `components/profile/PhoneField.tsx` (feature 06b) for the country picker + as-you-type phone formatting.

```typescript
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumber,
  type CountryCode,
} from "libphonenumber-js";

// Country list for the dropdown (flag via emoji, name via Intl.DisplayNames)
const countries = getCountries(); // ISO-3166 alpha-2[]
getCountryCallingCode("US"); // "1"

// Format as the user types (per selected country)
new AsYouType("US").input("4155551234"); // "(415) 555-1234"

// Restore country + national display from a stored E.164 value
const parsed = parsePhoneNumber("+14155551234"); // parsed.country, parsed.nationalNumber
```

**Rules:**

- The form/DB stores the **canonical E.164** string (`phone` column); `PhoneField` derives it via `AsYouType(country).getNumber()?.number` and re-parses it on load. Never store the display-formatted string.
- Flag emoji are derived from the ISO code (regional-indicator code points) — no flag image assets. (Renders as letters on platforms without emoji-flag support, e.g. Windows.)
- `AsYouType` formats partial input live; it can absorb a leading national-trunk digit (e.g. US "1") — expected for valid numbers, which never start with the trunk prefix.
