<wizard-report>
# PostHog post-wizard report

The wizard has completed a deep integration of PostHog analytics into JobPilot (Butler). Here is a summary of all changes made:

- **`instrumentation-client.ts`** (new) — initializes posthog-js on the client side using Next.js 15.3+ instrumentation hooks. Enables automatic exception capture and routes all events through a reverse proxy (`/ingest`).
- **`next.config.ts`** — added PostHog reverse proxy rewrites (`/ingest/*`, `/ingest/static/*`, `/ingest/array/*`) and `skipTrailingSlashRedirect: true`.
- **`components/auth/AuthProvider.tsx`** — calls `posthog.identify()` with the user's ID and email whenever a session is resolved, so all events are tied to the authenticated user.
- **`components/auth/SignOutButton.tsx`** — captures `sign_out_clicked` and calls `posthog.reset()` before signing out to detach the PostHog identity.
- **`app/(auth)/login/page.tsx`** — captures `sign_in_started` (with `provider`) when an OAuth button is clicked, and `sign_in_error` (with `provider` and `error`) on failure. Unhandled exceptions are forwarded to PostHog error tracking via `captureException`.
- **`app/(auth)/auth/callback/page.tsx`** — captures `sign_in_completed` when the OAuth callback resolves successfully.
- **`components/homepage/CtaButtons.tsx`** — converted to a client component; captures `cta_clicked` (with `label` and `location`) on each CTA button click.
- **`components/homepage/Hero.tsx`** — passes `location="hero"` to `CtaButtons`.
- **`components/homepage/CtaSection.tsx`** — passes `location="cta_section"` to `CtaButtons`.
- **`.env.local`** — `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` and `NEXT_PUBLIC_POSTHOG_HOST` written via the wizard-tools MCP (values never hardcoded in source).

## Events

| Event | Description | File |
|---|---|---|
| `sign_in_started` | User clicked Google or GitHub OAuth button. Properties: `provider`. | `app/(auth)/login/page.tsx` |
| `sign_in_error` | OAuth sign-in initiation failed. Properties: `provider`, `error`. | `app/(auth)/login/page.tsx` |
| `sign_in_completed` | OAuth callback resolved and user was authenticated. | `app/(auth)/auth/callback/page.tsx` |
| `sign_out_clicked` | User clicked the Sign Out button. | `components/auth/SignOutButton.tsx` |
| `cta_clicked` | User clicked a landing page CTA. Properties: `label`, `location`. | `components/homepage/CtaButtons.tsx` |

## Next steps

We've built a dashboard and five insights to monitor user behavior:

- [Analytics basics (wizard) — Dashboard](https://us.posthog.com/project/363028/dashboard/1696971)
- [Sign-ins over time (wizard)](https://us.posthog.com/project/363028/insights/5Aisf3on) — daily unique users who completed sign-in
- [Sign-in errors over time (wizard)](https://us.posthog.com/project/363028/insights/59WM31cs) — auth failure count over time
- [Sign-in provider breakdown (wizard)](https://us.posthog.com/project/363028/insights/ThkYd79Q) — Google vs GitHub sign-in attempts
- [CTA clicks by location (wizard)](https://us.posthog.com/project/363028/insights/taEFeT7G) — hero vs cta_section button engagement
- [Sign-in conversion funnel (wizard)](https://us.posthog.com/project/363028/insights/gUh9Inso) — CTA click → sign_in_started → sign_in_completed conversion rate

### Agent skill

We've left an agent skill folder in your project. You can use this context for further agent development when using Claude Code. This will help ensure the model provides the most up-to-date approaches for integrating PostHog.

</wizard-report>
