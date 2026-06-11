# UI Registry

Living document. Updated after every component is built. Read this before building any new component — match existing patterns exactly before inventing new ones.

---

## How to Use

Before building any component:

1. Check if a similar component already exists here
2. If yes — match its exact classes
3. If no — build it following ui-rules.md and ui-tokens.md, then add it here

After building any component — update this file with the component name, file path, and exact classes used.

---

## Buttons — canonical reference

_Imprinted 2026-06-10. All buttons share: `rounded-md` (8px), `text-sm font-medium`, a `transition`, and (where interactive/async) `disabled:cursor-not-allowed disabled:opacity-60`. Match one of these variants — do not invent new button styles._

| Variant                  | Background / border                | Text                  | Hover                                          | Used by                                                  |
| ------------------------ | ---------------------------------- | --------------------- | ---------------------------------------------- | -------------------------------------------------------- |
| **CTA (dark)**           | `bg-overlay-dark`                  | `text-accent-foreground` | `hover:opacity-90`                          | Marketing CTAs — Hero/CtaSection "Get Started", Navbar "Start for free" |
| **Primary (purple)**     | `bg-accent`                        | `text-accent-foreground` | `hover:opacity-90` (per ui-rules)           | In-app primary actions (Save Profile, Find Jobs, Research Company) — defined, not yet built |
| **Secondary (outline)**  | `border border-border bg-surface`  | `text-text-primary`   | `hover:bg-surface-secondary`                   | "Find Your First Match", OAuth provider buttons          |
| **Ghost**                | none                               | `text-text-secondary` | `hover:bg-surface-secondary hover:text-text-primary` | `SignOutButton`                                    |

**Pattern notes:**

- **Two "primary" backgrounds are intentional, not drift:** `bg-overlay-dark` (#131316) is the **marketing/landing CTA** look (design-driven decision); `bg-accent` (#7C5CFC) is the **in-app primary action** look per ui-rules/ui-tokens. New in-app action buttons use `bg-accent` — do **not** copy the dark CTA into the app surface.
- Padding scales with context (not a variant): compact `px-3 py-1.5` (ghost), default `px-4 py-2` (navbar CTA), comfortable `px-5 py-2.5` (hero CTAs), full-width form `w-full … px-4 py-3` (OAuth buttons). Pick by placement; keep `rounded-md` + `text-sm font-medium` constant.
- Icon buttons: `inline-flex items-center justify-center gap-2/gap-3` + inline SVG using token colors (`text-accent` / `text-text-primary` / `currentColor`) — never hardcoded brand hex.

---

## Components

### Auth

**Login page** — `app/(auth)/login/page.tsx` (follows the **Auth Pages** split-card layout in ui-rules.md)

- Page shell: `flex min-h-screen flex-1 items-center justify-center bg-background p-6`; card content wrapped in `<Suspense>` (uses `useSearchParams` for the `?error=` message)
- Card: `grid w-full max-w-5xl overflow-hidden rounded-2xl border border-border bg-surface` + token card shadow + `md:grid-cols-2`
- Left panel: `bg-[radial-gradient(60%_55%_at_15%_15%,var(--color-accent-light),transparent),radial-gradient(55%_50%_at_85%_70%,var(--color-info-light),transparent)] p-10 md:border-r md:border-border md:p-12 flex flex-col justify-between`. Pill badge `rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-dark` + `ShieldCheck` icon (`text-accent`); headline `text-4xl sm:text-5xl font-bold leading-[1.05] tracking-tight text-text-primary`; paragraph `text-text-secondary`; footnote `text-text-muted`
- Right panel: `flex flex-col justify-center gap-2 p-10 md:p-12`; eyebrow `text-sm text-text-secondary`; wordmark `text-3xl font-bold tracking-tight text-text-primary`; instruction `text-sm text-text-secondary`
- OAuth button (Google / GitHub): `inline-flex w-full items-center justify-center gap-3 rounded-md border border-border bg-surface px-4 py-3 text-sm font-medium text-text-primary hover:bg-surface-secondary disabled:cursor-not-allowed disabled:opacity-60` + inline token-colored icon `h-5 w-5` (Google → `Globe` `text-accent`; GitHub → `GitBranch` `text-text-primary`), redirecting state swaps label to "Redirecting…"
- Error text: `role="alert"` `text-center text-xs text-error`

**AuthProvider** — `components/auth/AuthProvider.tsx`

- Single source of auth state. Wraps the whole app in `app/layout.tsx`; calls `insforge.auth.getCurrentUser()` **once** and exposes `{ status: "loading" | "authed" | "anon", user, signOut }` via the `useAuth()` hook. `signOut()` calls the SDK then sets state to `anon`. All auth consumers (`AuthGuard`, `Navbar`, `SignOutButton`, login + callback pages) read this — no component fetches auth state on its own.

**AuthSpinner** — `components/auth/AuthSpinner.tsx`

- `role="status"` + `aria-label`; `h-8 w-8 animate-spin rounded-full border-2 border-border border-t-accent`, optional label `text-sm text-text-secondary`

**AuthGuard** — `components/auth/AuthGuard.tsx`

- Client wrapper; reads `useAuth()` status, redirects to `/login` when `anon`, renders `AuthSpinner` in a full-screen `bg-background` shell while not yet `authed`. Applied once via `app/(protected)/layout.tsx`.

**SignOutButton** — `components/auth/SignOutButton.tsx`

- Ghost button: `rounded-md px-3 py-1.5 text-sm font-medium text-text-secondary hover:bg-surface-secondary hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-60`. Calls `useAuth().signOut()` then `router.replace("/login")`; "Signing out…" pending label. (PostHog `reset()` added in feature 03.)

**Protected layout** — `app/(protected)/layout.tsx`

- Wraps children in `<AuthGuard>`, then renders the shared `<Navbar />` (no separate header) above a `flex flex-1 flex-col` content region inside a `flex min-h-screen flex-col` shell. The Navbar shows `SignOutButton` here because the user is authenticated.

### Layout

**Navbar** — `components/layout/Navbar.tsx` (shared across home + all protected pages — single source, no duplicate nav)

- Client component (auth-aware). Reads `useAuth()` (shared `AuthProvider` state — no own fetch) to pick the right-hand control.
- Container: `sticky top-0 z-50 h-16 w-full border-b border-border bg-surface`
- Inner: `mx-auto flex h-full max-w-[1280px] items-center justify-between px-6 md:px-8`
- Logo via `next/image` `/logo.png` `h-8 w-auto` (links `/`)
- Nav links (Dashboard, Find Jobs, Profile): `text-sm font-medium hover:text-accent`; active route (`usePathname`) → `text-accent`, otherwise `text-text-dark`
- Right control: logged out → "Start for free" dark CTA (`rounded-md bg-overlay-dark px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90` → `/login`); logged in → `SignOutButton`; while auth state is unknown → nothing (avoids showing the wrong control)

**Footer** — `components/layout/Footer.tsx`

- Container: `w-full border-t border-border bg-surface`
- Inner: `mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-6 py-8 md:flex-row md:px-8`
- Links: `text-sm font-medium text-text-secondary hover:text-accent`

**ComingSoon** — `components/layout/ComingSoon.tsx`

- Minimal placeholder for not-yet-built pages. Props: `title`, `phase`.
- Shell: `flex flex-1 flex-col items-center justify-center gap-2 bg-background px-6 py-16 text-center` (fills the protected layout's content region); title `text-2xl font-bold tracking-tight text-text-primary`; subtext `text-sm text-text-secondary` ("Coming in {phase}.")
- Used by the `(protected)` placeholder pages (`/dashboard`, `/profile`, `/find-jobs`), each rendered inside `<AuthGuard>` via `app/(protected)/layout.tsx`.

### Analytics

**TrackSection** — `components/analytics/TrackSection.tsx`

- Non-visual wrapper (renders a plain `<div>` around its children, no styling). Uses an `IntersectionObserver` to fire the `homepage_section_viewed` PostHog event once when a section scrolls into view (`threshold: 0`, `rootMargin: "0px 0px -15% 0px"` — height-independent so tall sections still register). No visual pattern to match — included here only so it isn't mistaken for a missing component. Client event helpers live in `lib/analytics.ts`; server-side helpers in `lib/posthog-server.ts`.

### Homepage

**CtaButtons** — `components/homepage/CtaButtons.tsx` (shared by Hero + CtaSection)

- Primary (dark): `inline-flex items-center gap-2 rounded-md bg-overlay-dark px-5 py-2.5 text-sm font-medium text-accent-foreground hover:opacity-90` + inline play-triangle SVG
- Secondary: `inline-flex items-center rounded-md border border-border bg-surface px-5 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-secondary`
- All CTAs link to `/login` (mock — auth not built yet)

**Hero** — `components/homepage/Hero.tsx`

- Section bg: `bg-surface` + dual radial gradient `bg-[radial-gradient(...var(--color-accent-light)...),radial-gradient(...var(--color-info-light)...)]`
- H1: `text-4xl font-bold leading-tight tracking-tight text-text-primary sm:text-5xl md:text-6xl`
- Subhead: `text-base text-text-secondary md:text-lg`

**DashboardPreview** — `components/homepage/DashboardPreview.tsx`

- Section bg: `bg-background`; image `/images/dashboard-demo.png` (4788×2416) `h-auto w-full rounded-xl border border-border` + soft shadow. `priority`.

**FeatureList** — `components/homepage/FeatureList.tsx` (shared)

- Props: `items: {title, description, highlight?}[]`, `accent: "accent" | "success"`
- Item: `border-t border-border border-l-2 py-6 pl-5 first:border-t-0`; highlighted item gets `border-l-accent` or `border-l-success`, others `border-l-transparent`
- Item title: `text-lg font-semibold text-text-primary`; desc: `text-sm leading-relaxed text-text-secondary`

**Features** ("Manage Your Job Search") — `components/homepage/Features.tsx`

- `bg-surface`, two-col grid `md:grid-cols-2`; text left + FeatureList (accent), `/images/jobs-lists.png` right in `rounded-2xl bg-surface-secondary p-6`
- Section heading: `text-3xl font-bold tracking-tight text-text-primary md:text-4xl`

**Confidence** ("Apply With More Confidence") — `components/homepage/Confidence.tsx`

- `bg-background`, two-col grid; `/images/agnet-log.png` left in white card with token shadow, text + FeatureList (success) right. Image uses `order-2 md:order-1` to sit left on desktop.

**Testimonial** — `components/homepage/Testimonial.tsx`

- `bg-surface`, centered `max-w-3xl`; eyebrow `text-xs font-medium uppercase tracking-wider text-accent`; quote `text-2xl font-semibold leading-snug text-text-primary md:text-3xl`; avatar `/images/user-icon.png` `h-10 w-10 rounded-full`

**CtaSection** — `components/homepage/CtaSection.tsx`

- Same dual radial gradient as Hero; H2 `text-3xl font-bold ... md:text-4xl`; reuses CtaButtons
