# Memory — PostHog Event Tracking (Feature 03)

Last updated: 2026-06-10

## What was built

- **Engagement event tracking** on top of the PostHog wizard's existing init. New files:
  - `lib/analytics.ts` — client event helpers (posthog-js).
  - `lib/posthog-server.ts` — server event helpers (posthog-node, `flushAt:1`/`flushInterval:0`, always `shutdown()`).
  - `components/analytics/TrackSection.tsx` — IntersectionObserver section-view tracker (non-visual wrapper).
- New events wired & verified live: `nav_clicked` (Navbar links), `cta_clicked` (Navbar "Start for free" + homepage CTAs), `homepage_section_viewed` (5 below-the-fold landing sections).
- Routed all of the wizard's inline `posthog.capture` calls (`app/(auth)/login/page.tsx`, `app/(auth)/auth/callback/page.tsx`, `components/auth/SignOutButton.tsx`, `components/homepage/CtaButtons.tsx`) through the typed helpers — single source of truth. `identify()`/`reset()`/`captureException()` left as direct lifecycle calls.
- Registered every event in `context/code-standards.md`; reconciled doc drift in `context/library-docs.md` + `context/project-overview.md`. Marked feature 03 complete in `context/progress-tracker.md`; updated `context/ui-registry.md`.

## Decisions made

- **Init lives in `instrumentation-client.ts`** (Next 15.3+ client-instrumentation hook), NOT the build-plan's `lib/posthog-client.ts` + root-layout approach. Browser token env var is `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` (not the build-plan's `NEXT_PUBLIC_POSTHOG_KEY`).
- **Client/server split:** client events live in `lib/analytics.ts` — `posthog.identify()` in `AuthProvider` attaches `distinct_id`, so client events do NOT pass `userId`. Server events live in `lib/posthog-server.ts` — they pass `userId` as both `distinctId` and a property (no identify context server-side). `job_search_started` = client; `job_found` / `profile_completed` / `company_researched` = server.
- All ingestion goes through the `/ingest` reverse proxy; proxy destination is now driven by `NEXT_PUBLIC_POSTHOG_HOST` in `next.config.ts` (was hardcoded), assets host derived from it.

## Problems solved

- **posthog-js drops events from bot user-agents by default** (`opt_out_useragent_filter:false`). Playwright's `chrome-headless-shell` reports `HeadlessChrome` (+ `navigator.webdriver`), so ALL captures are silently dropped — looks broken but isn't. Verify analytics with the **full "Google Chrome for Testing" build** (cached at `~/Library/Caches/ms-playwright/chromium-1223/...`), not the headless shell. UA-string spoofing alone is insufficient (Client Hints still leak HeadlessChrome).
- `window.posthog` is undefined under the module-import init (instrumentation-client.ts) — inspect/verify via network capture, not a global.
- OAuth redirect navigates away before posthog flushes `sign_in_started`, so it couldn't be observed in the verify harness (not a bug — identical helper path to the verified events).

## Current state

- Engagement events verified firing through `/ingest` via Playwright (`$pageview`, `$autocapture`, `$set`, `homepage_section_viewed`, `nav_clicked`, `cta_clicked`); **0** requests leaked directly to posthog.com. `tsc` + `next build` both clean.
- Product-event helpers are **stubs** — the underlying features don't exist yet, so `lib/posthog-server.ts` is currently unused.
- App is still at Phase 1. `/dashboard`, `/profile`, `/find-jobs` are `ComingSoon` placeholders.

## Next session starts with

- **Feature 04 — Database Schema** (next per `context/build-plan.md`): create `profiles`, `agent_runs`, `jobs` (incl. tailored fields + `company_research` jsonb + `source` 'search'|'url'), and `agent_logs` tables; create `resumes` storage bucket (authenticated access only); add RLS policies on all four tables always filtering by `user_id`. Use the InsForge MCP tools (`run-raw-sql`, `create-bucket`) for infra.

## Open questions

- Keep the unused `lib/posthog-server.ts` stub now, or remove it until Phase 2 first needs a server-side event? (Left in to satisfy build-plan feature 03's `lib/posthog-server.ts` requirement.)
- Auth events (`sign_in_started`, `sign_in_error`, `sign_in_completed`, `sign_out_clicked`) are verified by code path but not observed live — confirm during a later phase that actually runs the OAuth round-trip.
