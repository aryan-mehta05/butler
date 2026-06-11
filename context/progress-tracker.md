# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next.

---

## Current Status

**Phase:** Phase 1 — Foundation
**Last completed:** 03 PostHog Initialization (init + reverse proxy + identify wired by wizard; events registered in code-standards.md + engagement tracking added)
**Next:** 04 Database Schema

> ✅ **OAuth unblocked (2026-06-10):** `http://localhost:3000/auth/callback` is now in **InsForge dashboard → Auth → allowed redirect URLs**, and the admin `NEXT_PUBLIC_INSFORGE_API_KEY` was removed from `.env.local` (only the URL + anon key remain). The OAuth round-trip can now be tested locally. (Add the production callback URL when deploying.)

---

## Progress

### Phase 1 — Foundation

- [x] 01 Homepage
- [x] 02 Auth
- [x] 03 PostHog Initialization
- [ ] 04 Database Schema

### Phase 2 — Profile Page

- [ ] 05 Profile Page — Full UI
- [ ] 06 Profile Save Logic
- [ ] 07 AI Profile Extraction from Resume
- [ ] 08 Resume PDF Generation from Profile

### Phase 3 — Find Jobs Page

- [ ] 09 Find Jobs Page — Full UI
- [ ] 10 Adzuna Job Discovery
- [ ] 11 Filter + Sort + Pagination

### Phase 4 — Job Details Page

- [ ] 12 Job Details Page — Full UI
- [ ] 13 Company Research Agent

### Phase 5 — Dashboard

- [ ] 14 Dashboard Page — Full UI
- [ ] 15 Stats Bar — Real Data
- [ ] 16 Recent Activity — Real Data
- [ ] 17 Analytics Charts — PostHog Data

---

## Decisions Made During Build

- **Auth is client-session, not SSR/middleware** (feature 02). The installed SDK is `@insforge/sdk` (the context files' `@insforge/ssr` package does not exist). OAuth uses a PKCE verifier stored in browser `sessionStorage`, so the code exchange must run in the browser; the SSR server-owned-cookie model has an undocumented gap for OAuth (refresh token never reaches our server). Route protection is a client-side `AuthGuard`, not `middleware.ts`/`proxy.ts`. `architecture.md` and `library-docs.md` were corrected to match. See memory: `insforge-sdk-auth-reality`.
- **Single `AuthProvider` for all auth state** — wraps the app in `app/layout.tsx`, calls `getCurrentUser()` once, exposes `{ status, user, signOut }` via `useAuth()`. `AuthGuard`, `Navbar`, `SignOutButton`, and the login/callback pages all consume it — removed the four redundant per-component `getCurrentUser` fetches found in review. `signOut()` lives in the provider and resets state so logout takes effect without a hard reload. (Mobile nav non-issue: responsive/mobile is out of scope per project-overview.md.)
- **Shared Navbar across home + all protected pages** — the single `components/layout/Navbar.tsx` is now an auth-aware client component (active-link highlighting via `usePathname`; right control swaps "Start for free" ↔ `SignOutButton` based on `getCurrentUser`). The `(protected)` layout renders this Navbar instead of a bespoke header, so logged-in users get consistent navigation with no duplicate nav code. Auth screens (`/login`, `/auth/callback`) stay intentionally Navbar-free (focused).
- **Post-review fixes (feature 02):** added a sign-out path (`SignOutButton` in a minimal protected-layout header) closing the session-management loop; reconciled the login card to design tokens (`rounded-2xl` card / `rounded-md` buttons) and scoped the "no gradients on cards" rule to *content* cards so the auth brand panel's gradient is compliant; added explicit return types to all feature-02 components; added `role="status"`/`role="alert"` a11y. `/find-jobs/[id]` intentionally left for feature 12.
- **Protected routes live in an `app/(protected)/` route group** with a `layout.tsx` that wraps all children in `<AuthGuard>` once (URLs unchanged: `/dashboard`, `/profile`, `/find-jobs`). Chosen over wrapping each page individually — one guard, no repetition. `architecture.md` folder structure updated to match.
- **Minimal placeholder pages** for `/dashboard`, `/profile`, `/find-jobs` use a shared `ComingSoon` component (title + "Coming in Phase X"). They exist so the post-login redirect lands somewhere real and so `AuthGuard` is demonstrable now; full UIs come in their phases. (`/find-jobs/[id]` not stubbed — created with feature 12.)
- **Login page redesigned to a two-column split card** matching the provided design (left: gradient brand panel with pill badge + headline; right: provider buttons). Established the reusable **Auth Pages** layout in `ui-rules.md` for any future auth pages. Provider icons are token-colored inline SVGs (Google → accent globe, GitHub → dark git-branch) per the design.
- **OAuth callback lives at `/auth/callback`** (architecture.md originally said `/callback`). The SDK auto-detects `insforge_code` and exchanges on init; the callback page then `getCurrentUser()` → `/dashboard`.
- **Server-side InsForge access is deferred to Phase 2** (`lib/insforge-server.ts` not created yet — scope). When built, it will use `createServerClient({ accessToken })` with the access token passed from the client.
- **After-login redirect targets `/dashboard`** per build-plan, which 404s until feature 14 — expected; auth itself is verifiable via the redirect-if-authenticated logic on `/login`.
- **Brand icons (Google/GitHub) are inline monochrome SVGs using `currentColor`** — no hardcoded hex, no new icon dependency.
- **Next.js page files use default exports** (framework requirement) — the "named exports only" rule in code-standards applies to `components/`, not `app/**/page.tsx`.
- **Homepage CTAs link to `/login`** — auth (feature 02) and the authenticated/unauthenticated redirect logic are not built yet. All "Get Started" / "Start for free" / "Find Your First Match" CTAs point to `/login` for now; revisit to add the "→ /dashboard if authenticated" branch once auth lands.
- **Font switched Geist → Inter** in `app/layout.tsx` (ui-rules requires Inter via `next/font/google` bound to `--font-sans`). Removed Geist/Geist_Mono from the create-next-app default.
- **Homepage component names** deviate slightly from `architecture.md`'s illustrative `Hero/HowItWorks/Features` list to match the delivered design's actual sections: `Hero`, `DashboardPreview`, `Features` (Manage Your Job Search), `Confidence` (Apply With More Confidence), `Testimonial`, `CtaSection`, plus shared `CtaButtons` and `FeatureList`.
- **Dark CTA buttons** use `bg-overlay-dark` (#131316) per the design, not the purple `bg-accent` from the generic button spec — the landing page's primary CTAs are dark in the design (design is source of truth).
- **Hero/CTA gradients** built with Tailwind arbitrary radial gradients referencing token CSS vars (`var(--color-accent-light)`, `var(--color-info-light)`) — no hardcoded hex, no card-background gradients (sections only).
- The three preview screenshots (`dashboard-demo`, `jobs-lists`, `agnet-log`) already include their own browser/card/terminal chrome, so they're rendered directly with a shadow rather than re-framed.
- **PostHog (feature 03):** the PostHog wizard wired init (`instrumentation-client.ts`), the reverse proxy (`next.config.ts` → `/ingest`), `identify()` (`AuthProvider`), and the auth/CTA captures. It shipped event names that weren't in `code-standards.md` — those plus new engagement events are now all **registered** in that doc's PostHog Events table (single source of truth), and the env-var drift (`NEXT_PUBLIC_POSTHOG_KEY` / `lib/posthog-client.ts`) was corrected everywhere (incl. `library-docs.md`) to the real `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` / `instrumentation-client.ts`. Engagement events (`nav_clicked`, `cta_clicked`, `homepage_section_viewed`) fire via `components/analytics/TrackSection.tsx` (IntersectionObserver, fires height-independently via bottom `rootMargin`).
- **PostHog post-`/review` fixes:** (1) **client/server split** — `lib/analytics.ts` is client-only (posthog-js); created `lib/posthog-server.ts` (posthog-node, `flushAt:1`/`flushInterval:0`, always `shutdown()`) per build-plan, and moved the server-side product stubs (`job_found`, `profile_completed`, `company_researched`) there; only `job_search_started` stays client. (2) **single source** — routed every wizard inline `posthog.capture` (CtaButtons, SignOutButton, login, callback) through typed helpers; `identify()`/`reset()`/`captureException()` stay as direct lifecycle calls. (3) **`userId` rule reconciled** across `code-standards.md` + `library-docs.md` + `project-overview.md`: client omits it (identify attaches it), server passes it as `distinctId` + property. (4) `NEXT_PUBLIC_POSTHOG_HOST` wired into the `next.config.ts` proxy destination (no longer dead config). (5) `library-docs.md` PostHog section rewritten to match the live instrumentation-client.ts + proxy setup. Builds + `tsc` clean.

---

## Notes

_Add notes here as the build progresses — workarounds, patterns, anything that differs from the context files._

### Deferred — revisit in later phases (from feature 02 review)

These were accepted as fine for feature 02's scope but should be revisited when their phase arrives:

- **`AuthProvider` re-validates auth state only once on mount** (and on `signOut`). It does not refresh on tab focus or route change, so a session revoked in another tab stays stale until reload. **Revisit in Phase 2** when real authenticated data fetching lands — decide whether to add focus/route re-validation or accept the SPA default.
- **`AuthProvider` exposes `user` in context but nothing consumes it yet.** Intentional foundation. **Use in Phase 2** (e.g. pre-fill the non-editable profile email from `user.email`).
- **Homepage `CtaButtons` always link to `/login`** regardless of auth — the feature-01 deferred "→ `/dashboard` if authenticated" branch. Now that `useAuth()` exists, wire this whenever the homepage is next touched.
- **Minor convention:** `AuthProvider` props are typed inline rather than via the project's `type Props = { … }` pattern — tidy up when convenient.

_When `/remember save` is next run, fold these into `memory.md` so they survive across sessions._
