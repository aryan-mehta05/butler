# Code Standards

Implementation rules and conventions for the entire project. The AI agent must follow these in every session without exception. These rules prevent pattern drift across sessions.

---

## Engineering Mindset

The AI agent on this project operates as a senior engineer. This means:

- **Think before implementing** — understand what is being built and why before writing a single line
- **Read context files first** — never assume, always verify against architecture.md and project-overview.md
- **Scope is sacred** — only build what the current feature requires. Never go beyond scope even if it seems helpful
- **Every feature must be testable** — if it cannot be verified immediately after implementation, it is incomplete
- **Clean over clever** — simple readable code that a junior developer can understand is always preferred over clever abstractions
- **One thing at a time** — complete one feature fully before touching the next
- **Failures are expected** — wrap agent operations in try/catch, log failures, never let one failure crash everything

---

## TypeScript

- Strict mode enabled in tsconfig.json — no exceptions
- Never use `any` — use `unknown` and narrow the type
- Never use type assertions (`as SomeType`) unless absolutely necessary and commented why
- All function parameters and return types must be explicitly typed
- Use `type` for object shapes and unions — use `interface` only for extendable component props
- All async functions must have proper error handling — never let promises float unhandled
- Use `const` by default — only use `let` when reassignment is necessary

---

## Next.js 16 Conventions

- App Router only — no Pages Router
- React 19 — use React 19 APIs throughout
- All components are Server Components by default
- Only add `"use client"` when the component requires:
  - useState or useReducer
  - useEffect
  - Browser APIs
  - Event listeners
  - Third party client-only libraries (PostHog browser side)
- Never add `"use client"` to layout files unless absolutely required
- Data fetching happens in Server Components — never fetch in Client Components directly
- Route handlers live in `app/api/` — never put business logic directly in route handlers
- Server Actions live in `actions/` — never define Server Actions inline in components
- Caching is uncached by default — all dynamic code runs at request time
- Always read Next.js documentation before implementing any Next.js specific feature — APIs may differ from training data

---

## File and Folder Naming

- Folders: kebab-case — `job-details`, `agent-controls`
- Component files: PascalCase — `StatsBar.tsx`, `RecentActivity.tsx`
- Utility files: camelCase — `browserbase.ts`, `posthog-client.ts`
- Type files: camelCase — `index.ts`
- API route files: always `route.ts`
- Server Action files: camelCase — `profile.ts`, `jobs.ts`
- One component per file — never export multiple components from one file
- Index files only in `components/ui/` — never barrel export from other folders

---

## Component Structure

Every component follows this exact order:

```typescript
"use client"; // only if needed

// 1. External imports
import { useState } from "react";
import { Button } from "@/components/ui/button";

// 2. Internal imports
import { StatsCard } from "@/components/dashboard/StatsCard";

// 3. Type definitions
type Props = {
  jobId: string;
  matchScore: number;
};

// 4. Component
export function ComponentName({ jobId, matchScore }: Props) {
  // state
  // derived values
  // handlers
  // return JSX
}
```

- Never use default exports for components — always named exports
- Props type defined directly above the component — not in a separate types file unless shared
- No inline styles — all styling via Tailwind classes using CSS variables from ui-tokens.md

---

## Shared UI Primitives & Icons

To prevent drift, in-app UI is composed from a small set of shared primitives. **Reuse these — never re-implement a button, card, input, or icon inline.**

- **`components/ui/`** holds the project's shared UI primitives. (Note: this project does **not** use shadcn/ui despite the architecture stub — these are our own primitives. shadcn primitives would also live here if ever added.)
  - **`Button`** (`components/ui/Button.tsx`) — the single source for every button/CTA. Variants `primary | secondary | dark | ghost | link | linkedin` (`linkedin` = brand CTA using `--color-linkedin` tokens), sizes `sm | md | lg | block`, plus `fullWidth`, `icon`, `iconPosition`, and polymorphic rendering (pass `href` → renders a Next `Link`, otherwise a `<button>`). Also exports `buttonClasses(variant, size, opts)` for the rare case a non-button element needs the look (e.g. a `<label>` wrapping a file input).
  - **`Card`** (`components/ui/Card.tsx`) — the canonical white content card (token border, 16px radius, standard shadow). Layout (`flex`/`grid`/`gap`) is passed via `className`.
  - **`components/ui/styles.ts`** — shared class strings `inputClass` / `labelClass` for the form system. Every input/select/textarea/label uses these.
- **Icons: always `lucide-react`.** Never hand-author inline `<svg>` icons. Size with Tailwind (`h-4 w-4` inline/nav, `h-5 w-5` emphasis, `h-7 w-7` feature glyphs), color with token text classes (`text-accent`, `text-error`, `text-text-muted`, …) — never brand/raw hex. Always `aria-hidden="true"` on decorative icons. Allowed bespoke `<svg>` exceptions: a non-icon graphic (e.g. the profile completion progress ring) and a **brand logo lucide doesn't ship** (it dropped brand icons — no `Github`/`Linkedin`; the `ConnectedAccounts` LinkedIn glyph is inline, still `currentColor`/token-colored, never raw brand hex).

## Shared Types

- Shared data/domain types live in **`types/index.ts`** and are imported via `@/types` (e.g. `ProfileFormState`, `WorkExperience`, `Education`, `SelectOption`, `FeatureItem`). Never redefine a shared type locally.
- A component's `Props` type stays local (directly above the component) unless it is reused across files — only then does it move to `types/index.ts`.

---

## API Route Handlers

```typescript
// app/api/agent/find/route.ts

import { NextRequest, NextResponse } from "next/server";
import { createInsforgeServer } from "@/lib/insforge-server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // validate body
    // call agent function
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("[agent/find]", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}
```

- Every route handler has a try/catch
- Every route handler validates the request body before processing
- Errors are logged with the route path as prefix: `[agent/find]`
- Always return `{ success: boolean, data?: T, error?: string }`
- Never return raw data without the success wrapper

---

## Server Actions

```typescript
// actions/profile.ts

"use server";

import { revalidatePath } from "next/cache";
import { createInsforgeServer } from "@/lib/insforge-server";

export async function saveProfile(formData: ProfileFormData) {
  try {
    const insforge = await createInsforgeServer();
    // validate
    // write to DB
    revalidatePath("/profile");
    return { success: true };
  } catch (error) {
    console.error("[actions/profile]", error);
    return { success: false, error: "Failed to save profile" };
  }
}
```

- Every Server Action has a try/catch
- Every Server Action returns `{ success: boolean, error?: string }`
- Always call `revalidatePath` after mutations that affect page data
- Never throw from Server Actions — always return the error

---

## Agent Code

```typescript
// agent/adzuna.ts

export async function discoverJobs(
  jobTitle: string,
  location: string,
  profile: Profile,
  runId: string,
): Promise<{ success: boolean; jobs?: Job[]; error?: string }> {
  try {
    // implementation
    return { success: true, jobs };
  } catch (error) {
    await logAgentError(runId, null, error);
    return { success: false, error: String(error) };
  }
}
```

- Every agent function returns `{ success: boolean, error?: string }`
- Every agent function has a try/catch — never let one failure crash the run
- Errors are always logged to agent_logs table before returning
- Agent functions never import from `components/` or `actions/`
- Agent functions never use React hooks or browser APIs

---

## InsForge Client Usage

```typescript
// Browser context — Client Components only
import { insforge } from "@/lib/insforge-client";

// DB + storage go through .database / .storage on the client:
await insforge.database.from("profiles").select("*").eq("id", user.id).maybeSingle();
await insforge.storage.from("resumes").upload(`${user.id}/resume.pdf`, file);
```

> **Reality (feature 06): user-scoped writes currently run CLIENT-SIDE.** Auth is client-session and the SDK exposes no server-readable token, so there is no working `createInsforgeServer()` yet and **no Server Actions for user data**. User-scoped reads/writes use the authenticated **browser** client, wrapped in a `lib/<feature>.ts` data module (e.g. `lib/profile.ts`) so components still contain no DB logic. `createInsforgeServer()` / Server Actions return when the **server-owned-cookie migration** lands (deferred — see `architecture.md` Decision checkpoint; first genuinely needed for Phase-3 agent API-route writes).

- The DB API is **`insforge.database.from(...)`** — not `insforge.from(...)`.
- Keep DB/storage logic out of components — put it in a `lib/` data module, imported by the client component.
- Never use the browser client in a true server context (none today); never put a raw query in a component.
- Always scope every query to the current `user_id` — never query without a user filter (RLS enforces it; the filter is correctness/clarity).

---

## Error Handling

- Never use empty catch blocks — always log or handle
- Console errors always include context prefix: `[component/function name]`
- User-facing errors must be human readable — never expose raw error messages
- Agent errors go to agent_logs table — never surface raw agent errors to the UI
- API route errors return `status: 500` with generic message — never expose internals

---

## PostHog Events

All PostHog events must use these exact event names. Never invent new event names without adding them here first. This table is the single source of truth. Typed helpers fire them — **client** events from `lib/analytics.ts` (posthog-js), **server** events from `lib/posthog-server.ts` (posthog-node). Never call `posthog.capture()` inline.

`userId`: on **client** events it is **not** passed — `posthog.identify()` in `AuthProvider` attaches it. On **server** events it is required (passed as both `distinctId` and a `userId` property — there is no identify context server-side). The tables below list only the *additional* explicit properties.

### Product events (Phases 2–5 — helpers stubbed now, fire when each feature lands)

| Event                | When                                        | Side   | Helper home           | Explicit Properties |
| -------------------- | ------------------------------------------- | ------ | --------------------- | ------------------- |
| `job_search_started` | Find Jobs button clicked                    | client | `lib/analytics.ts`    | jobTitle, location  |
| `job_found`          | Each job discovered and saved (agent)       | server | `lib/posthog-server.ts` | source, matchScore |
| `profile_completed`  | Client save first reaches complete (feat 06)| client | `lib/analytics.ts`    | —                  |
| `company_researched` | Research agent writes the dossier           | server | `lib/posthog-server.ts` | jobId, company     |

`job_found` powers the Jobs Found Over Time and Match Score Distribution dashboard charts.
`company_researched` powers the Company Research Activity dashboard chart.
Always fire these with correct properties.

### Engagement & auth events (Phase 1 — wired)

| Event                     | When                                          | Explicit Properties |
| ------------------------- | --------------------------------------------- | ------------------- |
| `sign_in_started`         | Google/GitHub OAuth button clicked            | provider            |
| `sign_in_error`           | OAuth sign-in initiation failed               | provider, error     |
| `sign_in_completed`       | OAuth callback resolved, user authenticated   | —                   |
| `sign_out_clicked`        | Sign Out button clicked                       | —                   |
| `cta_clicked`             | Landing-page or navbar CTA clicked            | label, location     |
| `nav_clicked`             | Navbar destination link clicked               | item, href          |
| `homepage_section_viewed` | A landing-page section scrolls into view      | section             |

Do not add events beyond this table without registering them here first.

---

## Environment Variables

All environment variables defined in `.env.local` for development. Never hardcode any key, URL, or secret anywhere in the codebase.

| Variable                        | Used In                |
| ------------------------------- | ---------------------- |
| `NEXT_PUBLIC_INSFORGE_URL`      | lib/insforge-client.ts |
| `NEXT_PUBLIC_INSFORGE_ANON_KEY` | lib/insforge-client.ts |
| `BROWSERBASE_API_KEY`           | lib/browserbase.ts     |
| `BROWSERBASE_PROJECT_ID`        | lib/browserbase.ts     |
| `OPENAI_API_KEY`                | agent/ functions       |
| `ADZUNA_APP_ID`                 | lib/adzuna.ts          |
| `ADZUNA_APP_KEY`                | lib/adzuna.ts          |
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` | instrumentation-client.ts |
| `NEXT_PUBLIC_POSTHOG_HOST`      | instrumentation-client.ts |

`NEXT_PUBLIC_` prefix means the variable is exposed to the browser. Never add `NEXT_PUBLIC_` to secret keys.

---

## Match Threshold

The job match threshold is defined once as a constant. Never hardcode this value anywhere else.

```typescript
// lib/utils.ts
export const MATCH_THRESHOLD = 70;
```

Import and use `MATCH_THRESHOLD` everywhere this value is needed.

---

## Import Aliases

Always use the `@/` alias — never use relative imports that go up more than one level.

```typescript
// Correct
import { Button } from "@/components/ui/button";
import { insforge } from "@/lib/insforge-client";
import { MATCH_THRESHOLD } from "@/lib/utils";

// Never
import { Button } from "../../../components/ui/button";
```

---

## Comments

- No comments explaining what the code does — code must be self-explanatory
- Comments only for why — explaining a non-obvious decision
- Agent functions may have a brief comment explaining the Browserbase or Stagehand strategy
- Never leave TODO comments in committed code

---

## Dependencies

Never install a new package without a clear reason. Before installing anything check:

1. Does shadcn/ui already have this component?
2. Does Next.js already provide this functionality?
3. Is there a simpler native solution?

Approved dependencies for this project:

- `@insforge/ssr` — InsForge client
- `@browserbasehq/sdk` — Browserbase sessions
- `@browserbasehq/stagehand` — AI browser control
- `openai` — GPT-4o API
- `posthog-js` — PostHog browser client
- `posthog-node` — PostHog server client
- `@react-pdf/renderer` — Resume PDF generation
- `pdf-parse` — Extract text from uploaded PDF
- `zod` — Schema validation
- `lucide-react` — Icons
- `libphonenumber-js` — phone parsing/formatting + country/dial-code data (PhoneField)
- `tailwindcss` — Styling
- `shadcn/ui` components — UI primitives (note: not actually installed — our own primitives live in `components/ui/`; see Shared UI Primitives)

Do not install any other packages without updating this list first.
