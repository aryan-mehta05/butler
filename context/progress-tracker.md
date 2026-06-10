# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next.

---

## Current Status

**Phase:** Phase 1 — Foundation
**Last completed:** 01 Homepage (full UI, mock content, all sections)
**Next:** 02 Auth

---

## Progress

### Phase 1 — Foundation

- [x] 01 Homepage
- [ ] 02 Auth
- [ ] 03 PostHog Initialization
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

- **Homepage CTAs link to `/login`** — auth (feature 02) and the authenticated/unauthenticated redirect logic are not built yet. All "Get Started" / "Start for free" / "Find Your First Match" CTAs point to `/login` for now; revisit to add the "→ /dashboard if authenticated" branch once auth lands.
- **Font switched Geist → Inter** in `app/layout.tsx` (ui-rules requires Inter via `next/font/google` bound to `--font-sans`). Removed Geist/Geist_Mono from the create-next-app default.
- **Homepage component names** deviate slightly from `architecture.md`'s illustrative `Hero/HowItWorks/Features` list to match the delivered design's actual sections: `Hero`, `DashboardPreview`, `Features` (Manage Your Job Search), `Confidence` (Apply With More Confidence), `Testimonial`, `CtaSection`, plus shared `CtaButtons` and `FeatureList`.
- **Dark CTA buttons** use `bg-overlay-dark` (#131316) per the design, not the purple `bg-accent` from the generic button spec — the landing page's primary CTAs are dark in the design (design is source of truth).
- **Hero/CTA gradients** built with Tailwind arbitrary radial gradients referencing token CSS vars (`var(--color-accent-light)`, `var(--color-info-light)`) — no hardcoded hex, no card-background gradients (sections only).
- The three preview screenshots (`dashboard-demo`, `jobs-lists`, `agnet-log`) already include their own browser/card/terminal chrome, so they're rendered directly with a shadow rather than re-framed.

---

## Notes

_Add notes here as the build progresses — workarounds, patterns, anything that differs from the context files._
