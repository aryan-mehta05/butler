1# Build Plan

## Core Principle

Full page UI built with mock data first — verified visually before any logic is written. Then functionality is built and wired to the UI step by step. Every feature must be visible and testable before moving to the next. No invisible backend phases.

---

## Phase 1 — Foundation

### 01 Homepage

Build the complete homepage UI.

**UI:**

- Navbar — logo, Dashboard, Find Jobs, Profile links, Start for free button
- Hero section — headline, subheadline, Get Started CTA and Find Your First Match CTA
- Dashboard preview screenshot embedded below hero
- Features section — three value props with descriptions
- Testimonial section
- Bottom CTA section
- Footer

**Logic:**

- Get Started and Start for free → /login if not authenticated, /dashboard if authenticated

---

### 02 Auth

InsForge authentication — Google and GitHub OAuth.

**Pre-step (decide before building):** does auth / route protection need a server-readable session cookie? If no → client-session + client-side `AuthGuard` (the model used here). If yes → the server-owned-cookie + `proxy.ts` migration in `architecture.md`. See `architecture.md` → "Decision checkpoint".

**UI:**

- Login page — Google OAuth button, GitHub OAuth button

**Logic:**

- Google OAuth via InsForge
- GitHub OAuth via InsForge
- OAuth callback handler
- Session management
- Middleware protecting /dashboard, /profile, /find-jobs, /find-jobs/[id]
- After login → redirect to /dashboard

---

### 03 PostHog Initialization

Set up PostHog before any events fire. Must be done before any agent features.

**Logic:**

- Create lib/posthog-client.ts — PostHog browser client, initialized with NEXT_PUBLIC_POSTHOG_KEY and NEXT_PUBLIC_POSTHOG_HOST
- Create lib/posthog-server.ts — PostHog server client with flushAt: 1 and flushInterval: 0
- Initialize PostHog in root app layout — wraps entire app
- posthog.identify() called after successful login with user ID
- posthog.reset() called on logout

---

### 04 Database Schema

All InsForge tables and storage bucket created before any data is written.

**Logic:**

- Create `profiles` table with all columns from architecture.md
- Create `agent_runs` table
- Create `jobs` table with all columns including:
  - tailored fields
  - company_research jsonb column
  - source values: 'search' | 'url'
- Create `agent_logs` table
- Create `resumes` storage bucket with authenticated access only
- Row level security policies on all four tables — always filter by user_id

---

## Phase 2 — Profile Page

### 05 Profile Page — Full UI

Build the complete profile page UI with mock data. No save logic yet.

**UI:**

- Profile needs attention banner at top — completion percentage ring, missing field tags highlighted (e.g. PHONE, LOCATION, EDUCATION)
- Connected Accounts card — LinkedIn row with brand glyph, "Not connected" status, and a "Connect LinkedIn" button (UI only; the OAuth connect + import/apply flows are the LinkedIn Integration feature in Phase 6)
- Resume section — drag and drop upload area, "Click to upload or drag and drop" text, PDF only note, Select Resume button, Generate Resume from Profile button below
- Profile Information form with clearly labeled sections:
  - Personal Info — Full Name, Email (pre-filled, not editable), Phone Number, Location, LinkedIn URL, Portfolio/GitHub, Work Authorization dropdown
  - Professional Info — Current Job Title, Experience Level dropdown, Years of Experience, Skills tag input with Add button, Industries tag input with Add button
  - Work Experience — up to 3 roles, each with Company Name, Job Title, Start Date, End Date, Currently working here checkbox, Key Responsibilities textarea. Add role button.
  - Education — Highest Degree dropdown, Field of Study, Institution Name, Graduation Year
  - Job Preferences — Job Titles Seeking, Remote Preference dropdown, Salary Expectation, Preferred Locations, Cover Letter Tone dropdown
- Save Profile button at bottom

---

### 06 Profile Save Logic

Wire profile form to InsForge DB.

**Logic:**

- Server Action in actions/profile.ts saves all form fields to profiles table
- Resume PDF uploaded to InsForge Storage at resumes/{user_id}/resume.pdf with upsert: true
- resume_pdf_url saved to profiles table after upload
- is_complete set to true when all required fields are filled
- Completion percentage and missing fields calculated and saved
- Form pre-fills with existing data on return visits
- revalidatePath('/profile') called after save

---

### 06c Resume Persistence, Save UX & Preview

Hardening of the resume flow before extraction (07 reads the uploaded resume).

**Logic:**

- Persist resume reliably: store the deterministic storage **key** (`{user_id}/resume.pdf`) in `profiles.resume_pdf_url`, not the private bucket's unusable `url`. Existence/label/preview key off it (fixes the "filename disappears on save/refresh" report).
- `downloadResume(key)` in `lib/profile.ts` — authenticated `download()` → PDF-typed Blob.

**UI:**

- **Save resume** button in the Resume card — persists the staged file immediately (same idempotent upsert as delete-role); **Save Profile** at the bottom still also persists any staged resume.
- **View resume** button — opens the stored resume in a new tab via object URL.
- Status line + duplicate-click guards: "Resume uploaded." / "File already uploaded." / "Profile already saved — no changes to save." (UX behavior guard; the DB already can't duplicate — single upsert on `id` + fixed path).
- **Extract Profile from Resume** button added (inert, enabled only when a resume exists) as feature 07's entry point.

---

### 07 AI Profile Extraction from Resume ✅ Built (2026-06-23)

Extract from Resume button — GPT-4o reads uploaded PDF and auto-fills profile form fields.

> **As built:** client POSTs the PDF **bytes** (FormData) to a stateless `app/api/resume/extract/route.ts` (`runtime="nodejs"`) — the client-session gap means the route can't read Storage itself (no public token getter in the SDK), and the staged-unsaved case has no Storage object anyway. Route runs `pdf-parse` v2 + GPT-4o (`lib/resume-extractor.ts` + `lib/openai.ts`), coerces/validates the JSON server-side, returns it. Extract is enabled on a **stored OR freshly-staged** resume. **Empty profile → populate directly; non-empty → per-field review modal** (`ResumeExtractReview`) where the user accepts/rejects each field (chosen over a single overwrite confirm). Route hardened with PDF-only + ≤5MB + text-truncation + bounded `max_tokens`; it's unauthenticated (cost surface, not a data surface) — route auth deferred to the Phase-3 server-cookie migration. See `progress-tracker.md` for full decisions.

**UI:**

- **Extract Profile from Resume** button — already built and placed in the Resume card (feature 06c), currently inert (enabled only when a stored resume exists). Feature 07 just wires its `onExtract` handler to the extraction logic below; no new button needed.
- Loading state while processing
- **Overwrite vs keep choice:** if the form already has values, prompt before replacing — e.g. "Overwrite profile fields with details from this resume?" (confirm) so the user controls it. On a first/empty profile, populate directly (no destructive overwrite to worry about).
- Form fields populate automatically after extraction; user reviews/edits, then saves manually
- Applies on first upload too — uploading a resume should be able to fill an empty profile

**Logic:**

- pdf-parse extracts raw text from uploaded PDF buffer
- If extracted text is empty or too short — return error: "Could not extract text from this PDF. Please try a different file."
- GPT-4o reads extracted text and returns structured JSON matching all profile field names (the `ProfileFormState` shape)
- Form fields populated with extracted data (overwrite-confirmed when fields are non-empty)
- User saves manually after reviewing
- Note: the resume PDF is uploaded client-side (client-session); extraction needs the PDF text server-side (route/edge function) since `pdf-parse` is server-only

---

### 07b Profile Sections — Projects, Leadership & Multi-Entry Education ✅ Built (2026-06-24)

Pulled forward from Phase 8 so resume generation (08) has structured, multi-point data to toggle. Adds three sections that **mirror work experience** (jsonb arrays of entries, each with newline-separated bullets):

- **Education → array** (was a single object): multiple degrees, each with degree/field/institution/graduationYear + optional `highlights` bullets (GPA, honors, coursework). DB migrated (object → array, `id`+`highlights` added, default `'[]'`). Stays a **required** completion item (≥1 complete entry).
- **Projects** (new `projects jsonb`): name, technologies (comma-separated matching signal), optional link, bullet description. Optional. Cap 4.
- **Leadership/Volunteering** (new `leadership jsonb`): organization, role, dates, current, bullets. Optional. Cap 3.

Extraction (07) now fills all three (prompt + server-side coercion extended; `max_tokens` raised to 4000 so rich resumes don't truncate). UI generalized into a shared **EntrySection** (card list + add/edit modal) used by all four repeated sections; the old `WorkExperience{Item,Card,Modal}` were replaced. Delete is now **local** for every section (the dirty banner + Save Profile persist) — work-experience delete no longer persists immediately, for consistency. See `progress-tracker.md` for full decisions.

> Professional summary (a single `text` field) was the one originally-discussed addition **left for Phase 8** (no multi-entry shape; 08 can add it when needed). The profile-page IA/clutter restructure also stays in Phase 8.

---

### 08 Resume PDF Generation from Profile

Generate a clean professional PDF resume from current profile data using GPT-4o.

> **Guardrail (read-broadly):** the GPT prompt here must serialize the **whole profile** (all sections, incl. 07b's projects / leadership / multi-entry education and any future fields like a professional summary), not cherry-pick today's columns — so new profile fields flow into generation with no rework. Same guardrail applies to the matcher (10) and research (13); build one shared profile→prompt serializer. See memory `agents-read-profile-broadly`.
>
> **UX direction (user, 2026-06-24):** reuse the feature-07 **review-modal pattern as a section-toggle** — let the user pick which profile sections (each work/education/project/leadership entry, summary, etc.) go into the generated resume, and verify everything **still fits on a single page** when all toggles are on. The 07b multi-point sections were pulled forward specifically so this toggle UX has structured data to work with.

**Logic:**

- POST /api/resume/generate
- Reads current profile data from profiles table
- GPT-4o generates professional resume content:
  - Professional summary paragraph
  - Polished work experience bullet points
  - Clean professional language throughout
- @react-pdf/renderer renders GPT-4o output into clean single-page PDF using renderToBuffer()
- Buffer uploaded to InsForge Storage at resumes/{user_id}/resume.pdf with upsert: true
- resume_pdf_url updated in profiles table

---

## Phase 3 — Find Jobs Page

### 09 Find Jobs Page — Full UI

Build the complete Find Jobs page UI with mock data. No logic yet.

**UI:**

- Search controls card at top:
  - JOB TITLE label + input with search icon placeholder "Frontend Engineer"
  - LOCATION label + input placeholder "Remote, New York..."
  - Find Jobs button with search icon
  - Success message area below controls — green banner: "Found 8 jobs and saved 4 strong matches."
- Job list section below:
  - Filter bar: text search input "Filter by company or role...", All Matches dropdown, Match Score sort dropdown
  - Jobs table with columns: COMPANY, ROLE, MATCH SCORE (color coded progress bar + percentage), SALARY EST., SOURCE (Search/URL badge), DATE FOUND
  - Pagination — "Showing 1 to 6 of 24 results", Previous, page numbers, Next

---

### 10 Adzuna Job Discovery

Agent calls Adzuna API to find jobs matching user's search criteria, scores them against user profile, saves to DB.

**Logic:**

- POST /api/agent/find receives jobTitle and location from client
- Call Adzuna API:
  - GET https://api.adzuna.com/v1/api/jobs/{country}/search/1
  - params: what={jobTitle}, where={location}, results_per_page=10, app_id, app_key
  - Detect country from location input — default to 'us'
- For each job returned:
  - Extract title, company, location, salary, description snippet, redirect_url
  - GPT-4o scores job against user profile:
    - matchScore — integer 0-100
    - matchReason — one paragraph explanation
    - matchedSkills — skills user has that job requires
    - missingSkills — skills job requires that user lacks
  - Save complete record to jobs table:
    - source: 'search'
    - run_id from agent_runs record
    - All structured fields saved
- Create agent_run record in DB
- After all jobs saved — update agent_run with total count, return success message to frontend

**PostHog events:** `job_search_started`, `job_found`

---

### 11 Filter + Sort + Pagination ✅ Built (2026-06-26)

Wire filter tabs, sort dropdown, text search, and pagination to real InsForge DB data.

> **As built (11c — final model):** the live board is **ephemeral Adzuna discovery**, not a DB query. The Adzuna call carries **ONLY the job title(s) + location** (+ fixed `category=it-jobs`); it returns a **~150-job pool** (`searchJobsPool`, ≈3 calls across the user's roles) and **every filter, sort, and pagination is applied client-side over that pool** — nothing else hits the API URL. Filters: text (company/role), Experience Level (best-effort title-keyword — Adzuna has no seniority filter), Match tier (Strong ≥`MATCH_THRESHOLD`/Weak), Date Posted, Minimum Salary, Employment Type (best-effort on `contract_type`), Exclude Keywords, Remote only, + a client Sort (relevance/date/salary). **Initial load fetches jobs for all the user's roles** (`currentTitle` ∪ `jobTitlesSeeking`) and auto-seeds salary/remote/location from the profile (experience + employment type are NOT auto-applied). **Plus select-&-bulk-match** (checkbox column + "Match N selected" reusing `POST /api/agent/match`, ≤20). Distance + Title-only filters were dropped (can't be client-side). The build-plan's original "query `jobs` by match_score/found_at" model applies to a future **Matched/Saved view** (`loadJobs`), not the live discovery board. See `progress-tracker.md` feature 11/11c + `ui-registry.md`.

**Logic:**

- All Matches tab — all jobs for current user
- High Match filter — jobs with match_score >= 70
- Low Match filter — jobs with match_score < 70
- Sort by Match Score — order by match_score descending
- Sort by Newest — order by found_at descending
- Sort by Oldest — order by found_at ascending
- Text search — filter by company name or job title (case insensitive)
- Pagination — 20 jobs per page, total count shown
- All types of LinkedIn type filters for jobs (eg: Experience Level, Company, Employment Type, Remote toggle, etc.). Add any other useful filters you can think of

---

## Phase 4 — Job Details Page

### 12 Job Details Page — Full UI

Build the complete job details page UI. Job data from DB is already available from Phase 3 — wire real data for all job info and match sections immediately. Company research section shows empty state only.

**UI:**

- Back to Jobs link
- Job header — company logo placeholder, job title, company name, match score badge with percentage, View Job Post button (links to redirect_url)
- Info cards row — Salary Est., Location, Job Type, Date Found
- AI Match Reasoning section — match reason paragraph from GPT-4o
- Required Skills vs Your Profile — matched skills as green badges, missing skills as red/orange badges
- Job Description section — description content from Adzuna
- Company Research card — empty state with Research Company button. After research: structured dossier with company overview, tech stack, culture, why this role, interview prep
- Apply Now button (links to redirect_url, opens in new tab)

---

# Feature 13 — Company Research Agent (Updated)

Agent researches the company using their public website and builds a structured dossier using a single Browserbase session. Three data sources fused together: company website content, job description from DB, user profile from DB.

**Logic:**

- POST /api/agent/research receives jobId
- Load job data from DB — extract company_name, job description, matched_skills, missing_skills
- Load user profile from DB — skills, experience, work history
- Derive company homepage URL by following the Adzuna redirect with server-side fetch() — no browser needed for this step:
  - fetch(redirect_url, { redirect: "follow" }) follows HTTP redirects natively before the browser opens
  - Use response.url as the real employer job page URL
  - Strip subdomain from response.url hostname (e.g. jobs.stripe.com → stripe.com)
  - Construct homepage URL as https://{rootDomain}
  - If response.url still contains "adzuna.com" or fetch throws — fall back to https://www.{company}.com (company name from DB)
  - If Stagehand gets no meaningful content (oneLiner and productSummary empty) — skip browser research entirely, proceed to GPT-4o synthesis with job description and profile only
- Open single Browserbase session with Stagehand
  **Stagehand homepage extraction:**

```typescript
const homepage = await stagehand.extract({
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
```

If oneLiner and productSummary are empty — bail to synthesis with job description and profile only.

**Stagehand sub-page extraction (max 3 pages — prefer about/blog/engineering/product over careers):**

```typescript
const page = await stagehand.extract({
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
```

- Close Browserbase session after homepage + max 3 sub-pages
  **GPT-4o synthesis (runs after browser closes):**

System prompt:

```
You are a sharp career strategist preparing a candidate to apply for a specific role.
You are given (a) research collected from the company's own website, (b) the job posting,
and (c) the candidate's profile. Produce a concise, concrete briefing that gives this
specific candidate an edge for this specific role.

Rules:
- Ground every company claim in the provided research or job posting. Never invent
  funding, customers, headcount, or facts. If research was thin, infer carefully from
  the job posting and say what's inferred.
- Be specific to THIS candidate. Connect their actual skills and past work to this
  company's stack, product, and values. No generic advice that would apply to anyone.
- Turn the candidate's missing skills into a strategy: how to frame the gap honestly
  and what adjacent experience to lean on.
- Talking points and questions must reference real things from the research, the kind
  of detail that signals the candidate did their homework.
- Keep every item tight: one or two sentences. No fluff.

Return ONLY valid JSON.
```

User prompt feeds three data sources:

```
COMPANY RESEARCH (from their website): {companyResearch}
JOB POSTING: title, company, description, matched_skills, missing_skills
CANDIDATE PROFILE: current_title, years_experience, experience_level, skills, work_experience
```

Temperature: 0.4

**Dossier shape saved to jobs.company_research jsonb:**

```json
{
  "companyOverview": "string",
  "techStack": ["string"],
  "culture": ["string"],
  "whyThisRole": "string",
  "yourEdge": ["string"],
  "gapsToAddress": ["string"],
  "smartQuestions": ["string"],
  "interviewPrep": ["string"],
  "sources": ["string"]
}
```

- Save complete dossier to jobs.company_research jsonb column
- Always return a dossier — never fail silently. If browser research failed, GPT-4o synthesizes from job description and profile alone.
  **PostHog event:** `company_researched` — { userId, jobId, company }

---

## Job Details UI — Company Research Card (Updated)

The Company Research card on the job details page must render all 9 fields:

- **Company Overview** — paragraph
- **Tech Stack** — tag list
- **Culture** — bullet list
- **Why This Role** — paragraph
- **Your Edge** — bullet list (highlight — specific to this candidate)
- **Gaps to Address** — bullet list (reframed as strategy, not weaknesses)
- **Smart Questions** — bullet list (questions to ask in interview)
- **Interview Prep** — bullet list
- **Sources** — small text, links to pages researched

## Phase 5 — Dashboard

### 14 Dashboard Page — Full UI

Build the complete dashboard UI with mock data.
**UI:**

- Four stat cards: Total Jobs Found, Avg. Match Rate, Companies Researched, Cover Letters Generated — all showing mock numbers with trend indicators
- Recent Activity card — list of 5 activity entries with colored dots and timestamps
- Resume Tailoring Activity — bar chart (mock data, days of week)
- Jobs Found Over Time — line chart (mock data, days of week)
- Match Score Distribution — bar chart (mock data, score ranges 50-60%, 60-70%, 70-80%, 80-90%, 90-100%)
- Incomplete profile banner at top if profile not complete

---

### 15 Stats Bar — Real Data

Wire four stat cards to real InsForge DB data for current user.

**Logic:**

- Total Jobs Found — COUNT of jobs where user_id = current user
- Avg. Match Rate — AVG of match_score across all user jobs
- Companies Researched — COUNT of jobs where company_research IS NOT NULL and user_id = current user
- Jobs This Week — COUNT of jobs found in last 7 days

---

### 16 Recent Activity — Real Data

Wire recent activity list to real InsForge DB data for current user.

**Logic:**

- Query agent_runs table — most recent runs for current user
- Query jobs table — most recent company research entries for current user
- Merge and sort all by created_at descending — take last 5-10 entries
- Format each into human readable string:
  - agent_run completed → "Found X jobs for [jobTitle] — [time ago]"
  - company_research populated → "Researched [company] — [time ago]"
- Color coded dot per entry type — info blue, success green

---

### 17 Analytics Charts — PostHog Data

Wire three dashboard charts to real PostHog event data for current user.

**Logic:**

- Jobs Found Over Time — query PostHog for job_found events where distinctId = current userId, last 30 days, group by day
- Match Score Distribution — query PostHog for job_found events, extract matchScore property, group into ranges: 50-60, 60-70, 70-80, 80-90, 90-100
- Company Research Activity — query PostHog for company_researched events where distinctId = current userId, last 7 days, group by day
- All three charts rendered with recharts
- Empty state shown for each chart when no data exists yet

---

## Phase 6 — LinkedIn Integration (Future)

The "Connected Accounts" card UI ships with feature 05. This phase wires it to a real account and builds the workflows on top. Sequenced after the core product (Phases 1–5) is working end to end.

### 18 LinkedIn Account Connection

Connect a real LinkedIn account from the Connected Accounts card.

**Logic:**

- "Connect LinkedIn" → LinkedIn OAuth (provider configured on the InsForge backend; decide the auth-cookie model per `architecture.md` → Decision checkpoint, since storing LinkedIn tokens for server-side use likely needs the server-owned-cookie migration)
- Persist connection state + tokens for the current user (scoped to `user_id`)
- Connected Accounts card reflects live state: Not connected → Connected (account name) with a Disconnect action
- Never expose tokens to the client

### 19 LinkedIn Job Import

Import the user's LinkedIn jobs list into the jobs table.

**Logic:**

- Pull saved/recommended jobs from the connected LinkedIn account
- Map into the `jobs` table — `source: 'linkedin'` (extends the existing `search`/`url` CHECK — add the value via migration when built); GPT-4o scores each against the profile like Adzuna jobs
- Surfaces in the Find Jobs list alongside Adzuna results

### 20 LinkedIn Assisted Apply

Use the connected account to help apply across job types.

**Logic:**

- Support both LinkedIn Easy Apply and external-link postings
- Agent prepares/streamlines the application using the connected account and the user's profile/resume — user stays in control (manual-assisted, not blind auto-submit)
- Track apply activity for the dashboard/activity feed

**Note:** This supersedes the generic-form "auto apply" that remains out of scope — assisted apply here is account-driven and user-confirmed.

---

## Phase 7 — Multi-Source Job Integrations (Future)

**Why here:** sequence this *after* the core vertical slice works end to end with Adzuna (Phases 1–5) and after the LinkedIn account flow (Phase 6). Each new source is just another connector feeding the existing pipeline — discover → normalize to the `jobs` schema → the same GPT-4o scoring → Find Jobs list / Job Details — so the product doesn't change shape, it just gains inputs. Kept as **one phase** with a feature per source; if the gated sources prove heavy it can split into "7a: framework + open APIs" and "7b: gated/account sources."

> **Feasibility-first rule (per source):** before building a connector, spike a viable, ToS-compliant access path. Prefer **official API → partner API → authenticated-account access via the existing Browserbase + Stagehand browser infra** (reuse the company-research session pattern). Never abusive scraping. Several of these have restricted/partner-only or deprecated public APIs — validate access in the spike before committing the feature.

### 21 Job Source Framework

- A common connector interface (in `agent/` / `lib/`): each provider implements `search(criteria) → RawJob[]` + a `normalize(raw) → jobs-row` mapper into the existing `jobs` schema. Find Jobs fans out to the enabled sources, dedupes, scores once.
- Extend the `jobs.source` CHECK to allow the new values (migration via `run-raw-sql`). Keep `source` populated per result for the source badge.

### 22 Greenhouse (open API — do first)

- Greenhouse public Job Board API (per-company boards). Read + normalize + score. Lowest-friction source — good first connector after the framework.

### 23 Workday

- Per-tenant Workday job APIs (each employer has its own tenant/host). Needs per-company configuration; more involved than a single global API.

### 24 Glassdoor

- ⚠️ Glassdoor's public job API is largely deprecated / partner-gated. Spike access first; likely falls back to the **Browserbase + Stagehand** browser path (reuse company-research infra) if no compliant API is available.

### 25 JobRight

- Aggregator. Validate API availability + terms in the spike before building.

(LinkedIn jobs import is already **feature 19** in Phase 6.)

---

## Phase 8 — Profile Overview Page (Future — final)

**Why last:** this is a presentation/"profile home" layer that surfaces *everything* — saved profile data, resume, attached links, and LinkedIn connected status (Phase 6) — so it benefits from all prior features being in place. Pure UX; no new pipeline.

> **Deferred here (decided 2026-06-24):** the **profile-page clutter / information-architecture restructure** (the form is long and gets longer with 07b's new sections) lives in this phase — `/profile` → read-only overview, form → `/profile/edit` with **sectioned/accordion navigation** (progressive disclosure, one section expanded at a time). Also deferred here: a **professional summary** field (a small `text` column; the only one of the originally-discussed additions NOT pulled forward, since it has no multi-entry shape and resume-gen 08 can add it when needed), plus multi-profile and multi-resume. **NOT deferred:** projects, leadership/volunteering, and education-as-array were pulled forward to **feature 07b** (built early so resume-gen 08 has structured multi-point data to toggle).

### 26 Profile Overview Page

**UI:**

- `/profile` becomes a **read/overview** page (social-profile style, themed to the site); the current form moves to **`/profile/edit`**, reached via an **Edit** button (and per-section edit affordances).
- Profile photo/avatar; name · current title · location.
- Each profile section rendered read-only with a **per-section completeness flag** (a clear "needs attention" marker on sections with missing required fields) + a quick link to edit that section.
- Attached-profile **buttons**: LinkedIn, GitHub, Portfolio (themed). **LinkedIn connected status** badge (from Phase 6).
- Resume: present/uploaded status + view/download. **(View via authenticated `download()` → object URL → new tab already shipped in feature 06c; this page just surfaces present/uploaded status read-only.)**

**Schema/notes:**

- New **profile photo** → add `avatar_url` column + photo upload to InsForge Storage (non-breaking `ALTER TABLE ADD COLUMN`).
- Portfolio: `portfolio_url` already exists. If a distinct "personal portfolio" *separate from* GitHub is wanted, add one field then (e.g. `website_url`) — decide during this feature.
- Routing change (`/profile` → overview, `/profile/edit` → form) touches the navbar Profile link + post-login redirect expectations — account for it.

---

## Feature Count

| Phase                              | Features |
| ---------------------------------- | -------- |
| Phase 1 — Foundation               | 4        |
| Phase 2 — Profile                  | 4        |
| Phase 3 — Find Jobs                | 3        |
| Phase 4 — Job Details              | 2        |
| Phase 5 — Dashboard                | 4        |
| Phase 6 — LinkedIn (future)        | 3        |
| Phase 7 — Job Integrations (future)| 5 (provisional) |
| Phase 8 — Profile Overview (future)| 1        |
| **Total**                          | **26**   |

_Phase 7/8 counts are provisional — future planning, refine when those phases start._
