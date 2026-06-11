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

_Imprinted 2026-06-10, **componentized 2026-06-11**. All buttons are now the shared **`Button`** component (`components/ui/Button.tsx`) — do not hand-write button classes. The variants below are its `variant` prop. All share `rounded-md` (8px), `text-sm font-medium`, `transition`, `gap-2`, and `disabled:cursor-not-allowed disabled:opacity-60`._

| Variant                  | Background / border                | Text                  | Hover                                          | Used by                                                  |
| ------------------------ | ---------------------------------- | --------------------- | ---------------------------------------------- | -------------------------------------------------------- |
| **CTA (dark)**           | `bg-overlay-dark`                  | `text-accent-foreground` | `hover:opacity-90`                          | Marketing CTAs — Hero/CtaSection "Get Started", Navbar "Start for free" |
| **Primary (purple)**     | `bg-accent`                        | `text-accent-foreground` | `hover:opacity-90` (per ui-rules)           | In-app primary actions (Save Profile, Find Jobs, Research Company) — defined, not yet built |
| **Secondary (outline)**  | `border border-border bg-surface`  | `text-text-primary`   | `hover:bg-surface-secondary`                   | "Find Your First Match", OAuth provider buttons          |
| **Ghost**                | none                               | `text-text-secondary` | `hover:bg-surface-secondary hover:text-text-primary` | `SignOutButton`                                    |

**Pattern notes:**

- **Two "primary" backgrounds are intentional, not drift:** `bg-overlay-dark` (#131316) is the **marketing/landing CTA** look (design-driven decision); `bg-accent` (#7C5CFC) is the **in-app primary action** look per ui-rules/ui-tokens. New in-app action buttons use `bg-accent` — do **not** copy the dark CTA into the app surface.
- Padding scales with context (not a variant): compact `px-3 py-1.5` (ghost), default `px-4 py-2` (navbar CTA), comfortable `px-5 py-2.5` (hero CTAs), full-width form `w-full … px-4 py-3` (OAuth buttons). Pick by placement; keep `rounded-md` + `text-sm font-medium` constant.
- Icon buttons: pass the `icon` prop (a lucide icon) + `iconPosition`. The component handles `gap-2` and alignment.

---

## Shared primitives (`components/ui/`)

_Added 2026-06-11. The reusable in-app primitives. **Build with these — never re-implement a button/card/input/icon inline.** (This project does not use shadcn/ui; these are our own primitives living in `components/ui/`.)_

**Button** — `components/ui/Button.tsx` (+ `buttonClasses` helper, + exported `ButtonVariant`/`ButtonSize` types)

- Props: `variant` (`primary | secondary | dark | ghost | link | linkedin`), `size` (`sm` px-3 py-1.5 · `md` px-4 py-2 · `lg` px-5 py-2.5 · `block` px-4 py-3), `fullWidth`, `icon`, `iconPosition` (`left`/`right`), `className`, plus all native `<button>`/`<a>` attrs.
- **Polymorphic:** pass `href` → renders a Next `Link`; otherwise a `<button>`.
- `buttonClasses(variant, size, { fullWidth, className })` returns the same class string for the rare non-button that needs the look — used by ResumeUpload's `<label>` file-picker (`buttonClasses("secondary","md")`).
- Variant → class: primary `bg-accent text-accent-foreground hover:opacity-90` · dark `bg-overlay-dark text-accent-foreground hover:opacity-90` · secondary `border border-border bg-surface text-text-primary hover:bg-surface-secondary` · ghost `text-text-secondary hover:bg-surface-secondary hover:text-text-primary` · link `text-accent hover:opacity-80` (text-only, no padding) · linkedin `bg-linkedin text-linkedin-foreground hover:opacity-90` (LinkedIn-brand CTA, uses the `--color-linkedin` tokens).
- Used by: CtaButtons, Navbar ("Start for free"), SignOutButton (ghost/sm), login OAuth buttons (secondary/block/fullWidth), TagInput "Add", ResumeUpload "Generate" + "Select Resume" label, ProfileForm "Save Profile" (primary/block/fullWidth) + "Add role" (link).

**Card** — `components/ui/Card.tsx`

- The canonical white content card: `rounded-2xl border border-border bg-surface p-6 shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)]`. Renders a `<section>`; pass layout (`flex`/`grid`/`gap`) via `className`. Used by CompletionIndicator, ResumeUpload, and the Profile Information card. (The login split-card and Confidence image frame are bespoke shells, not this card.)

**Field styles** — `components/ui/styles.ts`

- `inputClass` (the full input/select/textarea class string) and `labelClass` (`text-xs font-medium uppercase tracking-wide text-text-secondary`). Imported by Field, SelectField (`${inputClass} appearance-none pr-9`), TagInput (`${inputClass} flex-1`), WorkExperienceItem (end-date input + `${inputClass} resize-y` textarea).

**Icons** — `lucide-react` (project standard; replaced all hand-authored inline SVGs 2026-06-11)

- Size with Tailwind (`h-4 w-4` default), color with token text classes (icons inherit `currentColor`), `aria-hidden="true"` on decorative icons. Map of which icon is used where lives in `ui-rules.md` → Icons. The only remaining bespoke `<svg>` is CompletionIndicator's progress ring (a graphic, not an icon).

---

## Components

### Auth

**Login page** — `app/(auth)/login/page.tsx` (follows the **Auth Pages** split-card layout in ui-rules.md)

- Page shell: `flex min-h-screen flex-1 items-center justify-center bg-background p-6`; card content wrapped in `<Suspense>` (uses `useSearchParams` for the `?error=` message)
- Card: `grid w-full max-w-5xl overflow-hidden rounded-2xl border border-border bg-surface` + token card shadow + `md:grid-cols-2`
- Left panel: `bg-[radial-gradient(60%_55%_at_15%_15%,var(--color-accent-light),transparent),radial-gradient(55%_50%_at_85%_70%,var(--color-info-light),transparent)] p-10 md:border-r md:border-border md:p-12 flex flex-col justify-between`. Pill badge `rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-dark` + `ShieldCheck` icon (`text-accent`); headline `text-4xl sm:text-5xl font-bold leading-[1.05] tracking-tight text-text-primary`; paragraph `text-text-secondary`; footnote `text-text-muted`
- Right panel: `flex flex-col justify-center gap-2 p-10 md:p-12`; eyebrow `text-sm text-text-secondary`; wordmark `text-3xl font-bold tracking-tight text-text-primary`; instruction `text-sm text-text-secondary`
- Pill badge icon + OAuth icons are now **lucide** (`ShieldCheck` `text-accent`; Google `Globe` `text-accent`; GitHub `GitBranch` `text-text-primary`, all `h-5 w-5` for OAuth / `h-4 w-4` for the pill). lucide dropped its brand `Github` icon, so `GitBranch` remains the token-colored GitHub mark.
- OAuth button: `<Button variant="secondary" size="block" fullWidth icon={<…/>}>`; redirecting state swaps label to "Redirecting…"
- Error text: `role="alert"` `text-center text-xs text-error`

**AuthProvider** — `components/auth/AuthProvider.tsx`

- Single source of auth state. Wraps the whole app in `app/layout.tsx`; calls `insforge.auth.getCurrentUser()` **once** and exposes `{ status: "loading" | "authed" | "anon", user, signOut }` via the `useAuth()` hook. `signOut()` calls the SDK then sets state to `anon`. All auth consumers (`AuthGuard`, `Navbar`, `SignOutButton`, login + callback pages) read this — no component fetches auth state on its own.

**AuthSpinner** — `components/auth/AuthSpinner.tsx`

- `role="status"` + `aria-label`; `h-8 w-8 animate-spin rounded-full border-2 border-border border-t-accent`, optional label `text-sm text-text-secondary`

**AuthGuard** — `components/auth/AuthGuard.tsx`

- Client wrapper; reads `useAuth()` status, redirects to `/login` when `anon`, renders `AuthSpinner` in a full-screen `bg-background` shell while not yet `authed`. Applied once via `app/(protected)/layout.tsx`.

**SignOutButton** — `components/auth/SignOutButton.tsx`

- `<Button variant="ghost" size="sm">`. Calls `useAuth().signOut()` then `router.replace("/login")`; "Signing out…" pending label. (PostHog `reset()` added in feature 03.)

**Protected layout** — `app/(protected)/layout.tsx`

- Wraps children in `<AuthGuard>`, then renders the shared `<Navbar />` (no separate header) above a `flex flex-1 flex-col` content region inside a `flex min-h-screen flex-col` shell. The Navbar shows `SignOutButton` here because the user is authenticated.

### Layout

**Navbar** — `components/layout/Navbar.tsx` (shared across home + all protected pages — single source, no duplicate nav)

- Client component (auth-aware). Reads `useAuth()` (shared `AuthProvider` state — no own fetch) to pick the right-hand control.
- Container: `sticky top-0 z-50 h-16 w-full border-b border-border bg-surface`
- Inner: `mx-auto flex h-full max-w-[1280px] items-center justify-between px-6 md:px-8`
- Logo via `next/image` `/logo.png` `h-8 w-auto` (links `/`)
- Nav links (Dashboard, Find Jobs, Profile): `inline-flex items-center gap-2 text-sm font-medium hover:text-accent` with a **leading lucide icon** `h-4 w-4` (Dashboard `LayoutGrid`, Find Jobs `Search`, Profile `User`); active route (`usePathname`) → `text-accent` (icon inherits), otherwise `text-text-dark`
- Right control: logged out → `<Button variant="dark" href="/login">Start for free</Button>`; logged in → `SignOutButton`; while auth state is unknown → nothing (avoids showing the wrong control)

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

- Two `<Button size="lg" href="/login">`: "Get Started" (`variant="dark"`, `icon={<Play className="h-3.5 w-3.5 fill-current"/>}` `iconPosition="right"`) + "Find Your First Match" (`variant="secondary"`)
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

### Profile

_Imprinted 2026-06-11 (feature 05); **refactored to shared primitives 2026-06-11**. The profile page established the **in-app form system** — labeled inputs, selects, tag inputs. These now sit on the shared primitives above: cards are `<Card>`, buttons are `<Button>`, input/label classes come from `components/ui/styles.ts`, and all icons are **lucide**. Page shell: server page renders one stateful client orchestrator inside `<main className="flex-1 bg-background">` → `<div className="mx-auto w-full max-w-3xl px-6 py-8">`. Cards stack at `gap-6`._

**ConnectedAccounts** — `components/profile/ConnectedAccounts.tsx`

- "Connected Accounts" `<Card>` between the needs-attention banner and the Resume card. Header (`h2` + `text-sm text-text-secondary` subtitle), then a `rounded-lg border border-border p-4 flex items-center justify-between` row: left = brand tile (`h-10 w-10 rounded-lg bg-linkedin-light text-linkedin` holding an inline LinkedIn glyph) + "LinkedIn" / "Not connected" text; right = `<Button variant="linkedin">Connect LinkedIn</Button>`. UI only — connect/import/apply is Phase 6. The LinkedIn glyph is an **allowed inline-SVG exception** (lucide has no `Linkedin` brand icon; `fill="currentColor"` + `text-linkedin`, never raw brand hex).

**Form field primitives** — shared, controlled (value + onChange), label-wrapped for a11y

- **Field** — `components/profile/Field.tsx`. Labeled text input using `labelClass` + `inputClass` (`components/ui/styles.ts`). Optional `icon` prop (a lucide icon) renders a `pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted` suffix; `disabled` is the read-only look (used for the pre-filled Email).
- **SelectField** — `components/profile/SelectField.tsx`. Native `<select>` with `${inputClass} appearance-none pr-9` + a lucide `ChevronDown` (`h-4 w-4 text-text-muted`) absolutely positioned right. Options are `SelectOption[]` from `@/types`.
- **TagInput** — `components/profile/TagInput.tsx` (client). `labelClass` label + (`${inputClass} flex-1` input + `<Button variant="secondary">Add</Button>`). Commits on Enter or Add. Tags are neutral pills: `inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-secondary px-3 py-1 text-xs font-medium text-text-dark` with a lucide `X` (`h-3 w-3`) remove button. (Profile skill/industry tags are neutral — distinct from the colored match-skill badges in ui-tokens.)
- **WorkExperienceItem** — `components/profile/WorkExperienceItem.tsx`. One role in a nested `rounded-lg border border-border p-4` sub-card (note: `rounded-lg` inside the `rounded-2xl` Card — 2 radius levels, within the limit). Company/Title row, Start/End row (End has a `Currently working here` checkbox `h-3.5 w-3.5 rounded border-border accent-accent`; when checked the end-date input is disabled), Key Responsibilities `<textarea>` (`${inputClass} resize-y`). Start date uses Field's `icon` with a lucide `Calendar`. Top-right remove button (lucide `X`) shown when `canRemove`.

**ProfileForm** — `components/profile/ProfileForm.tsx` (client orchestrator, owns all form state)

- Renders the three cards in order: `CompletionIndicator` (only when `missing.length > 0`), `ResumeUpload`, then the **Profile Information** `<Card>`. Inside that card, sections are `<div className="flex flex-col divide-y divide-border">` with each section `flex flex-col gap-4` + `pb-8`/`py-8`/`pt-8` for thin separators. Section heading `h3 text-sm font-semibold text-text-primary`. Two-column field rows use `grid grid-cols-1 gap-4 sm:grid-cols-2`; full-width fields sit outside the grid.
- Five sections: Personal Info, Professional Info, Work Experience (≤3 roles; **+ Add role** is `<Button variant="link" icon={<Plus/>}>`, hidden at 3), Education, Job Preferences. **Cover Letter Tone is intentionally omitted** (not in the design; cover letters are out of scope).
- **Save Profile** — `<Button variant="primary" size="block" fullWidth>`. No handler yet (save logic is feature 06).
- Completion is computed **live** from form state over a 10-field checklist; `percent` + `missing` flow to `CompletionIndicator`, so editing the form updates the banner in real time. Mock initial state matches the design (70%, missing Phone/Location/Education).

**CompletionIndicator** — `components/profile/CompletionIndicator.tsx`

- "Profile needs attention" banner — a `<Card className="flex items-center justify-between gap-6">`. Left: lucide `CircleAlert` (`h-5 w-5 text-error`) + `h2` title + `text-sm text-text-secondary` copy + missing-field pills `rounded-full bg-error/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-error`. Right: a 96px SVG progress ring — track `stroke-border-light`, fill `stroke-error` (the ring is always error-toned because this is an attention state), `strokeWidth=6`, `-rotate-90`, `strokeDasharray`/`strokeDashoffset` driven by `percent`, with centered `{percent}%` label. Props: `percent`, `missing`.

**ResumeUpload** — `components/profile/ResumeUpload.tsx` (client)

- Resume `<Card>`. Dashed dropzone `flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 text-center` toggling `border-accent bg-accent-muted` on drag vs `border-border bg-surface-secondary`. lucide `CloudUpload` (`h-7 w-7 text-accent`), "Click to upload or drag and drop" + "PDF formatting only. Maximum file size 5MB." muted note. **Select Resume** is a `<label>`-wrapped hidden `<input type="file" accept="application/pdf">` styled with `buttonClasses("secondary","md")`. Footer row (border-top) pairs muted prompt text with `<Button variant="primary" icon={<FileText/>}>Generate Resume from Profile</Button>`. PDF-only filename capture only — no upload (feature 06/08).
