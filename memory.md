# Memory — JobPilot Homepage Build (kickoff)

Last updated: 2026-06-10

## What was built

Nothing substantive yet. `app/page.tsx` still contains the scaffold placeholder
(`<h1 className="bg-info-dark text-white text-3xl">JobPilot</h1>`). No homepage
sections have been implemented this session.

## Decisions made

None locked yet. The task is to build the complete homepage to match
`context/designs/landing-page.png` exactly, using images from `public/`.

## Problems solved

- `sips --cropOffset` produced unreliable / non-aligned crops when slicing the
  tall design PNG into readable bands. Switched approach: installed **Pillow
  (v12.2.0)** into the active pyenv python3 (3.12.0) so the design can be cropped
  precisely with PIL instead. Use Python/PIL for any further image slicing.
- Design source is large: `context/designs/landing-page.png` is **5792 × 15508 px**.
  It must be cropped into sections to read text/layout reliably.

## Current state

Still in the read/investigate phase. Observed rough section structure of the
landing page (top → bottom):
1. Navbar — "JobPilot" logo left, nav links (Dashboard, Find Jobs, Profile),
   dark CTA button top-right.
2. Hero — headline "Job hunting is hard. Your tools shouldn't be." + subheadline,
   two CTAs: "Get Started" (dark) and "Find Your First Match" (secondary), on a
   light purple/blue gradient background.
3. Dashboard preview — browser-framed card (url bar "jobpilot.ai/dashboard")
   showing dashboard with stat cards: Total Jobs Found 284 (+12%), Avg. Match
   Rate 82% (+3%), Companies Researched 35, Jobs This Week 28; plus Recent
   Activity / Company Research Activity panels and a bar chart.
4. "Manage Your Job Search With Ease" — left copy with value props, right job list image.
5. "Apply With More Confidence, Every Time" — left dark terminal/agent-log image, right copy.
6. Testimonial quote section.
7. Bottom CTA — "Your next job search can feel a lot less overwhelming" + buttons.
8. Footer — logo + links.

IMPORTANT: The 9 context files listed in AGENTS.md have NOT all been read yet
(only AGENTS.md and page.tsx were read). The reading-order requirement is still
outstanding.

## Next session starts with

1. Read the 9 context files in the exact order AGENTS.md mandates:
   project-overview → architecture → ui-tokens → ui-rules → ui-registry →
   code-standards → library-docs → build-plan → progress-tracker.
2. Read the relevant Next.js guide in `node_modules/next/dist/docs/` before
   writing code (this Next.js has breaking changes vs. training data).
3. Crop `context/designs/landing-page.png` with PIL to read exact copy/spacing
   per section, list `public/` assets, then build the homepage section by section
   using design tokens only (no hardcoded hex / raw Tailwind color classes).
4. After building: update `context/progress-tracker.md` and
   `context/ui-registry.md`; run `/imprint` for new components.

## Open questions

- Exact design tokens, spacing scale, and component conventions are unknown until
  the context files (ui-tokens, ui-rules, ui-registry, code-standards) are read.
- Which `public/` image files map to which sections needs confirming by listing
  `public/` and matching against the design.
