# UI Rules

Concise rules for building JobPilot UI. Design assets are available — use them as the source of truth for visual decisions. These rules cover the most important patterns and constraints to keep the UI consistent without over-specifying every detail.

> **Source of truth = the mockups in `context/designs/` (+ the tokens in `ui-tokens.md`).** Colors/shades in ad-hoc screenshots pasted into a prompt are NOT authoritative — ignore them and keep the mockup/token colors **unless the user explicitly asks to use a screenshot's colors**. (e.g. the profile "needs attention" banner stays error-red per the mockup even though a later screenshot showed orange/purple.)

---

## Font

Always import Inter via `next/font/google` in the root layout.

```typescript
import { Inter } from "next/font/google";
const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
```

The `--font-sans` variable is already declared in `@theme` in globals.css. Apply the font variable class to the `<html>` tag in root layout. Never use system fonts as the primary font.

---

## Layout

- Page max-width: 1440px, centered
- Main content area padding: 32px on all sides
- Gap between page sections: 24px
- Header height: 64px, full width, white background, padding 0 24px
- All pages use top navbar only — no sidebar, no drawer

---

## Auth Pages

All auth pages (login, and any future sign-in / verification / reset pages) use one shared layout: a centered **split card** on the page background. This is the source-of-truth layout for auth — match it.

- Page shell: `flex min-h-screen items-center justify-center bg-background p-6`
- Card: `grid max-w-5xl overflow-hidden rounded-2xl border border-border bg-surface` (16px card radius token) + standard card shadow; `md:grid-cols-2` (stacks to one column on mobile)
- **Left panel (brand / context):** soft dual-radial gradient using `var(--color-accent-light)` + `var(--color-info-light)` over `bg-surface`, `md:border-r md:border-border`, generous padding (`p-10 md:p-12`), `flex flex-col justify-between`. Holds a pill badge at top (`rounded-full border border-border` + accent icon), a large headline (`text-4xl sm:text-5xl font-bold tracking-tight text-text-primary`), a supporting paragraph (`text-text-secondary`), and a muted footnote (`text-text-muted`). The gradient is allowed here because this brand panel is a hero-style shell, not a content card (see Do Nots).
- **Right panel (action):** plain `bg-surface`, `flex flex-col justify-center`, same padding. Holds an eyebrow (`text-sm text-text-secondary`), the wordmark (`text-3xl font-bold text-text-primary`), a one-line instruction, then the provider buttons.
- **Provider buttons:** full width, `rounded-md border border-border bg-surface px-4 py-3 text-sm font-medium text-text-primary hover:bg-surface-secondary` (8px button radius token), `inline-flex items-center justify-center gap-3`, with a disabled state (`disabled:cursor-not-allowed disabled:opacity-60`) for the redirecting state. Icons are inline SVGs using token colors (`text-accent` / `text-text-primary`) — never hardcoded brand hex.
- Error text: `text-center text-xs text-error`.

---

## Navbar

Three nav items: Dashboard, Find Jobs, Profile.

- Each nav item has a **leading lucide icon** (`h-4 w-4`, inherits the link color): Dashboard → `LayoutGrid`, Find Jobs → `Search`, Profile → `User`. Item is `inline-flex items-center gap-2`.
- Active item: `text-accent` (#7C5CFC), font-weight 500, 14px — resolved from the current route via `usePathname` (icon turns accent too, via `currentColor`)
- Inactive item: `text-text-dark` (#364153), font-weight 500, 14px
- No underline — active state is color change only
- Navbar always white background, full viewport width
- Auth-aware right control: logged out → "Start for free" dark CTA (`/login`); logged in → `SignOutButton`

---

## Cards

Every content section lives in a card.

```
background: #FFFFFF
border: 1px solid #E7EAF3
border-radius: 16px
padding: 24px
box-shadow: 0px 1px 3px rgba(0,0,0,0.1), 0px 1px 2px -1px rgba(0,0,0,0.1)
```

Never use colored card backgrounds — always white. Color goes inside cards via badges, bars, and text, never on the card surface itself.

---

## Typography Hierarchy

Three levels used consistently throughout:

**Section headings** — card titles, page section titles

```
font-size: 16px
font-weight: 600
color: #101828
line-height: 24px
```

**Body / primary content text**

```
font-size: 14px
font-weight: 500
color: #101828
line-height: 20px
```

**Secondary / muted text** — labels, timestamps, subtitles

```
font-size: 12px
font-weight: 400
color: #99A1AF
line-height: 16px
```

Stat numbers on dashboard use 30px / weight 600 / color #101828.

---

## Badges

All badges use `border-radius: 9999px` (pill shape) unless specified otherwise.

```
padding: 2px 8px
font-size: 12px
font-weight: 500
```

Trend badges on stat cards use `border-radius: 4px` (not pill) with `#ECFDF5` background and `#009966` text.

---

## Buttons

**Primary button:**

```
background: #7C5CFC
color: #FFFFFF
border-radius: 8px
padding: 8px 16px
font-size: 14px
font-weight: 500
```

**Secondary button:**

```
background: #FFFFFF
border: 1px solid #E7EAF3
color: #101828
border-radius: 8px
padding: 8px 16px
```

---

## Icons

- **Library: `lucide-react` only.** Never hand-author inline `<svg>` icons (the one exception is a non-icon graphic like the profile completion ring).
- Render icons via shared components/buttons where possible; standalone icons get a Tailwind size + token color: `h-4 w-4` (inline/nav/buttons), `h-5 w-5` (emphasis, e.g. alert / OAuth), `h-7 w-7` (feature glyph like the resume upload cloud).
- Color always via token text classes (`text-accent`, `text-error`, `text-text-muted`, `text-text-primary`) — icons inherit `currentColor`, so a colored link/button colors its icon automatically. Never brand or raw hex.
- Decorative icons always carry `aria-hidden="true"`.
- **Brand-logo exception:** lucide dropped brand icons (no `Github`, no `Linkedin`). When a real brand mark is required, an inline `<svg>` is allowed — but still token-colored via `currentColor` (e.g. `text-linkedin`), never raw brand hex. The LinkedIn glyph in `ConnectedAccounts` is the one such case so far. Brand CTAs use the matching `Button` variant (`linkedin` → `--color-linkedin` tokens).
- Icon ↔ usage map (built so far): nav Dashboard `LayoutGrid` · Find Jobs `Search` · Profile `User`; login pill `ShieldCheck`, Google `Globe`, GitHub `GitBranch`; CTA `Play` (filled); resume dropzone `CloudUpload`, Generate Resume `FileText`, Save resume `Save`, View resume `ExternalLink`, Extract Profile from Resume `Sparkles`; select chevron `ChevronDown`; tag/role remove `X`; date `Calendar`; add role `Plus`; needs-attention `CircleAlert`; Connected Accounts → inline LinkedIn brand glyph.

---

## Form Inputs

```
background: #FFFFFF
border: 1px solid #E7EAF3
border-radius: 8px
padding: 8px 12px
font-size: 14px
color: #101828
placeholder color: #99A1AF
focus: ring-1 ring-accent border-accent
```

---

## Table (Jobs List)

- No alternating row colors — white rows only, separated by border
- Row border: `1px solid #E7EAF3` between rows
- Column headers: uppercase, 12px, font-weight 500, color `#6A7282`
- Row text: 14px, color `#101828`
- Hover state: `background: #F9FAFB`

---

## Match Score Bar

Inline progress bar shown next to the percentage number.

```
height: 4px
border-radius: 9999px
background track: #E7EAF3
```

Fill color by score (tiered to the `find-jobs.png` mockup — use `matchScoreColor(score)` in `lib/utils.ts`, never hardcode):

- 90-100%: `bg-success` (#10B981, green)
- 80-89%: `bg-info` (#61A8FF, blue)
- Below 80%: `bg-warning` (#FF8904, orange)

---

## Empty States

Every section that can be empty must have an empty state. Keep it minimal:

- Short descriptive text in `color: #99A1AF`
- Optional icon above text
- CTA button if there's a logical next action

---

## Tailwind v4 Note

This project uses Tailwind v4. Tokens are defined with `@theme` in globals.css — no `tailwind.config.ts` needed. Never define colors in a config file. Always use `@theme` for new tokens.

---

## Do Nots

- Never use Tailwind's built-in color classes (`bg-purple-500`, `text-gray-600`) — use project tokens only
- Never define colors in `tailwind.config.ts` — use `@theme` in globals.css
- Never add gradients to **content** card backgrounds (dashboard, job, profile cards — always white). Page-level hero/auth shells (Hero, CtaSection, the auth split card's brand panel) may use the soft token gradients.
- Never use more than one font weight in a single UI element
- Never show raw error messages to users — always show human readable text
- Never stack more than 2 levels of border radius inside each other
- Never use `position: fixed` for UI elements — use normal flow layout
