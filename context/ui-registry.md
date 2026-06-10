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

## Components

### Layout

**Navbar** — `components/layout/Navbar.tsx`

- Container: `sticky top-0 z-50 h-16 w-full border-b border-border bg-surface`
- Inner: `mx-auto flex h-full max-w-[1280px] items-center justify-between px-6 md:px-8`
- Logo via `next/image` `/logo.png` `h-8 w-auto`
- Nav links: `text-sm font-medium text-text-dark hover:text-accent` (Dashboard, Find Jobs, Profile)
- CTA button: `rounded-md bg-overlay-dark px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90`

**Footer** — `components/layout/Footer.tsx`

- Container: `w-full border-t border-border bg-surface`
- Inner: `mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-6 py-8 md:flex-row md:px-8`
- Links: `text-sm font-medium text-text-secondary hover:text-accent`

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
