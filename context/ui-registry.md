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

- `inputClass` (the full input/select/textarea class string) and `labelClass` (`text-xs font-medium uppercase tracking-wide text-text-secondary`). Imported by every field primitive + the custom popover triggers (Combobox/MultiSelect/MonthYearPicker reuse `inputClass` on their trigger buttons for a consistent input look).

**Modal** — `components/ui/Modal.tsx` (client)

- Native `<dialog>` in the top layer (avoids `position: fixed`, which ui-rules forbids). Props `{ open, onClose, title, size?, children }`; Esc + backdrop close; `X` close button in a bordered header; panel `rounded-2xl border border-border bg-surface …`, backdrop `backdrop:bg-overlay/40`. **`size`**: `"md"` (default, `max-w-lg`), `"lg"` (`max-w-4xl`, wide side-by-side content), `"xl"` (`max-w-6xl`), or `"2xl"` (`max-w-7xl` — the app's max content width, for the roomy resume generate/edit + live-preview split, 08c). Mount it only while open so children re-init fresh. Used by `WorkExperienceModal` (lg), `ResumeExtractReview` (lg), `ResumeGenerateModal` (2xl), and the re-extract / keep-both confirms (md). **Two `<dialog>`s can stack** (top layer) — the keep-both confirm (08c) opens over the still-mounted generate modal so edits survive a cancel.

**Combobox** — `components/ui/Combobox.tsx` (client)

- Searchable single-select. Trigger styled with `inputClass`; popover (absolute, `z-20`) has a search box + filtered list (capped at 60). Optional `allowOther` adds an "Other (enter manually)…" row → switches to a free-text input with `otherHelperText`; a loaded value not in `options` auto-enters Other mode. Props: `label, value, onChange, options, placeholder?, allowOther?, otherHelperText?, error?`. Dismiss via `useClickOutside`. Used for **Institution Name** (US universities + Other).

**MultiSelect** — `components/ui/MultiSelect.tsx` (client)

- Searchable multi-select → **accent chips** (same chip style as TagInput). Trigger `inputClass`; popover lists options minus already-selected; chips below with `X` remove. Props: `label, options, selected, onChange, placeholder?`. Used for **Industries Worked In**.

**Popover shell (shared pattern — extract to `components/ui/Popover.tsx` when next touched)**

- `Combobox`, `MultiSelect`, `PhoneField`, and `MonthYearPicker` all dismiss via `lib/useClickOutside.ts` and share the same popover shell + (for the searchable ones) search header:
  - Shell: `absolute … z-20 mt-1 overflow-hidden rounded-md border border-border bg-surface shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)]`
  - Search header: `flex items-center gap-2 border-b border-border px-3 py-2` + `Search` icon + a borderless `focus:outline-none` input
  - List: `max-h-60 overflow-y-auto py-1`; option rows `w-full px-3 py-2 text-left text-sm hover:bg-surface-secondary`, selected → `font-medium text-accent`
- **Directive for future work:** these classes are currently copy-pasted (consistent, not drift). When a **5th popover** is built — or whenever one of these is next substantially edited — extract this shell + search-header + outside-click wiring into a reusable **`components/ui/Popover.tsx`** and refactor the four onto it (keep it adaptable: accept trigger, optional search, and arbitrary content). Until then, **match these exact classes**.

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

**Form field primitives** — shared, controlled (value + onChange), label-wrapped for a11y. All accept an optional **`error?: string`** that renders a `role="alert" text-xs text-error` line below the control (feature-06b inline validation).

- **Field** — `components/profile/Field.tsx`. Labeled text input using `labelClass` + `inputClass`. Optional `icon` suffix; `disabled` is the read-only look (pre-filled Email); `error`.
- **SelectField** — `components/profile/SelectField.tsx`. Native `<select>` with `${inputClass} appearance-none pr-9` + lucide `ChevronDown`. `options: SelectOption[]`, `error`.
- **TagInput** — `components/profile/TagInput.tsx` (client). Free-text tags: `labelClass` + (`${inputClass} flex-1` + `<Button variant="secondary">Add</Button>`), commit on Enter/Add, **accent chips** with `X` remove, `error`. (Used for **Skills**. Industries moved to `MultiSelect` — pick from a list, not free text.)
- **Canonical chip** (shared by TagInput + MultiSelect): `inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-muted px-3 py-1 text-xs font-medium text-accent`, with an `X` remove button `text-accent/70 hover:text-accent`. Accent-toned (not neutral) so selected skills/industries stand out from the white card. Match this for any future tag/chip.
- **PhoneField** — `components/profile/PhoneField.tsx` (client). Country dropdown (emoji flag + `+code`, searchable, from `libphonenumber-js` `getCountries()`/`getCountryCallingCode` + `Intl.DisplayNames`) next to a `tel` input formatted as-you-type via `AsYouType(country)`. Stores **E.164** in the form (`onChange(e164)`), parses it back to country+national on load. `error`.
- **MonthYearPicker** — `components/profile/MonthYearPicker.tsx` (client). Themed month+year popover (year stepper + 3-col month grid). Trigger styled with `inputClass` + lucide `Calendar`; value is `"January 2022"`. `label` optional (omitted for the End-Date column which has its own label row). Replaces the old plain date text inputs.
**Repeated-entry sections (generalized 2026-06-24, feature 07b)** — work experience, education, projects, and leadership all render through one shared system. The old `WorkExperienceItem/Card/Modal` were **deleted** and replaced by:

- **EntrySection** — `components/profile/EntrySection.tsx` (client, generic `<T extends {id}>`). The orchestrator for any repeated section: a heading + "Add {noun}" link (hidden at `max`), a list of `EntryCard`s, an empty-state hint, an optional `error` line, and the add/edit `EntryModal`. Props: `title, noun, items, max, onChange, emptyHint, error?, busy?, makeEmpty, canSave, invalidHint, card(item)→{title,subtitle?,meta?}, renderForm(draft,setDraft)`. **Add/edit/delete are all local** (`onChange`) — the parent's dirty banner + Save Profile persist; nothing saves on its own. `busy` dims cards during a save.
- **EntryCard** — `components/profile/EntryCard.tsx`. Generic compact card (`rounded-lg border p-4 flex items-center justify-between`): `title` · `subtitle` + muted `meta` line; lucide `Pencil`/`Trash2` icon buttons with passed-in aria labels; `deleting` dims it.
- **EntryModal** — `components/profile/EntryModal.tsx`. Generic add/edit shell: wraps `Modal` at **`size="lg"`** + footer (`Cancel` secondary / `Save {noun}` primary, disabled until `canSave`) + a `text-right text-xs text-text-muted` invalid hint.
- **Form bodies** (rendered inside `EntryModal` via `renderForm`):
  - **RoleFields** — `components/profile/RoleFields.tsx` (generic). Org/role text pair (field names + labels passed via `primaryKey`/`secondaryKey` props) + Start/End `MonthYearPicker` (End → `Present` box when current) + a bullets `<textarea>` with a "one point per line" helper. Used by **work experience** (company/title, "Key Responsibilities") and **leadership** (organization/role, "Key Contributions").
  - **ProjectFields** — `components/profile/ProjectFields.tsx`. Name + Technologies + Link + description bullets `<textarea>`.
  - **EducationFields** — `components/profile/EducationFields.tsx`. Degree `SelectField` + Field `Field` + Institution `Combobox` (US universities + Other) + Graduation Year + optional Highlights `<textarea>`.
- **Bullet convention:** the three bullet `<textarea>`s (responsibilities / project description / education highlights) all carry the helper "One point per line — each line becomes a separate bullet." Extraction fills them newline-separated.

**ProfileForm** — `components/profile/ProfileForm.tsx` (client orchestrator, owns all form state + load/save)

- Loads the row on mount (`lib/profile.loadProfile`, spinner while loading), wires `Save Profile` (`saveProfile`, pending/error/"Profile saved." states), Email read-only from `useAuth().user.email`.
- **Dirty tracking (06c):** `isDirty = JSON.stringify(form) !== lastSavedSnapshot || stagedResume !== null` (snapshot set on load + after every successful save). Drives:
  - **Unsaved-changes banner** at the very top of the column (above CompletionIndicator), shown only while `isDirty`: `rounded-2xl border border-error/30 bg-error/10 px-5 py-4` (the standard tinted-alert shell, error-toned), `CircleAlert` (`h-5 w-5`) + "You have unsaved changes." in `text-error`, with a primary **Save changes** button (→ same `handleSave`).
  - **Bottom Save Profile button states:** `saving` → "Saving…" · `isDirty` → "Save Profile" · else → "Saved"; `disabled={saving || !isDirty}`. (With the banner + disabled-when-clean button, the "Profile already saved" message path is now effectively unreachable from the UI — kept as a defensive guard.)
- Sections + fields: Personal (Field, **PhoneField**, Field, Field, Field, **Work Authorization** `SelectField` w/ US options), Professional (Field, SelectField, Field, **Skills** TagInput, **Industries** MultiSelect), then four **`EntrySection`** blocks (07b) — **Work Experience** (≤3), **Education** (≤3, required), **Projects** (≤4, optional), **Leadership & Volunteering** (≤3, optional) — each cards + "Add {noun}" → add/edit modal; **all add/edit/delete are local + persist on Save Profile** (delete no longer persists immediately); then Job Preferences. Section order: Personal · Professional · Work Experience · Education · Projects · Leadership · Job Preferences.
- **Inline validation:** `showErrors` flips true on first Save click; required fields then show `error` (Field/PhoneField/TagInput) or a `text-error` section note (work experience, education). Save still proceeds (partial profiles allowed, `is_complete=false`). Completion list in the card is the companion surface.
- Completion computed live via `computeCompletion` (`lib/profile`); `percent`+`missing` → `CompletionIndicator`.

**CompletionIndicator** — `components/profile/CompletionIndicator.tsx`

- "Profile needs attention" card, shown until 100% (parent hides it at 100%). **5-tier color coding by `percent`** (see ui-tokens → Profile Completion Colors): the whole card is tinted with the tier color (`border-<tier>/30 bg-<tier>/10`), and the ring fill / `{percent}%` / `CircleAlert` / missing-field pills all use the tier color. Tier→class map uses literal strings (`stroke-error-dark`, `bg-warning/10`, …) so Tailwind generates them. Directive copy names the count of missing fields; the missing list renders as tier-colored pills (this is the #6 missing-field surface). Right side: 96px SVG ring (track `stroke-border-light`, fill = tier). Props: `percent`, `missing`. (No longer uses `<Card>` — it needs the tinted bg instead of white.)

**ResumeUpload** — `components/profile/ResumeUpload.tsx` (client)

- Resume `<Card>`. Dashed dropzone toggling `border-accent bg-accent-muted` on drag. lucide `CloudUpload` (`h-7 w-7 text-accent`); **Select Resume** is a `<label>`-wrapped hidden file input styled with `buttonClasses("secondary","md")`. **Validates PDF + ≤5MB**, inline `text-error` on failure (local state).
- **Dropzone label states (06c):** staged-not-saved → plain filename (`text-text-primary`); resume stored → a **blue clickable link** that previews it (`<button>` `inline-flex items-center gap-1.5 text-sm font-medium text-info-dark hover:underline` + `<ExternalLink h-4 w-4>`, label = session filename or `"View your uploaded resume (PDF)"`, `"Opening…"` while `viewingResume`); nothing → `"Upload your resume (PDF)"` placeholder. The blue link is the **view affordance** (no separate View button) — keep it `text-info-dark` (reads as a hyperlink; accent purple is for non-link actions).
- **Save resume (06c)** — `<Button variant="primary" icon={<Save/>}>` (label → `"Saving…"`), rendered **only while a file is staged-but-unsaved**, with a `text-xs text-text-muted` "This resume isn’t saved yet." note beside it. Disappears once saved (state shown by the blue link), so no idempotent message needed here.
- **Status line (06c)** — parent-owned `status: { text, tone } | null` (`ResumeStatus`, exported from this file). Tone → class: `info` `text-text-secondary` · `success` `text-success` · `error` `text-error`; `text-sm`; `role="status"` for success else `role="alert"`. **Convention: idempotent + error messages are red (`error` tone); success green; `info` (neutral) only for non-error notices (e.g. the inert Extract "coming soon").** Status lines **auto-dismiss after 5s** (notification-style) via a `useEffect` timer in ProfileForm — inline required-field errors (the per-field `errors` object) are separate and persist. The bottom **Save Profile** status reuses the same tone→class mapping (`text-center text-sm`).
- **Footer actions (06c, Extract wired in 07)** — `border-t border-border pt-4 flex flex-col gap-3`: a **center-aligned** prompt (`text-center text-sm text-text-secondary`) above a `grid grid-cols-2 gap-3` of two equal half-width `fullWidth` buttons — **Extract Profile from Resume** (`<Button variant="secondary" icon={<Sparkles/>}>`, enabled on a **stored OR freshly-staged** resume — `disabled={!(hasStoredResume || stagedFileName) || extracting}`; label → `"Extracting…"` while busy) and **Generate Resume from Profile** (`<Button variant="primary" icon={<FileText/>}>`, inert until feature 08).
- **Props:** `onFileSelected(file|null)`, `stagedFileName`, `hasStoredResume`, `savedFileName`, `onSaveResume`, `savingResume`, `onViewResume`, `viewingResume`, `onExtract`, `extracting`, `status`. ProfileForm owns the staged `File`, the stored resume **key**, the session `savedFileName`, all save/view/extract handlers, and the dirty-tracking that guards duplicate saves. New lucide icons: `Save`, `ExternalLink`, `Sparkles`.

**ResumeExtractReview** — `components/profile/ResumeExtractReview.tsx` (client, feature 07)

- Per-field review modal shown after extraction **only when the profile is non-empty** (empty profiles populate directly — no modal). Wraps the shared `Modal` at **`size="lg"`** (`max-w-4xl`) for room to show the current → extracted diff side by side (title "Review extracted details").
- Body: a prompt row with a **Select all / Clear all** toggle (`text-accent` text button), then a `divide-y divide-border` scroll list (`max-h-[50vh] overflow-y-auto`) of one row per extracted field. Each row = a `<label>` with a checkbox (`accent-accent`, default checked) + the field label + a **current → extracted** diff (`before` in `text-text-muted`, italic "Empty" when blank; lucide `ArrowRight` separator `sm:block`; `after` in `text-text-primary` when accepted else `text-text-muted`). Footer: `Cancel` (secondary) / **Apply N fields** (primary, disabled when none selected).
- Heterogeneous values are stringified by a local `describe(key, source)`: enums → option label (via `lib/options`), arrays → comma-joined, `workExperience` → `"Title — Company; …"`, `education` → `"Degree, Field — Institution Year"`. Field labels live in a `FIELD_LABELS` map keyed by `ExtractableKey`.
- Props: `current` (ProfileFormState), `extracted` (ExtractedProfile), `onCancel`, `onConfirm(acceptedKeys: ExtractableKey[])`. ProfileForm applies accepted keys via `mergeExtractedProfile` (un-accepted/un-extracted fields are never blanked) — the form goes dirty; **extraction never saves**. The field metadata/merge/emptiness helpers (`EXTRACTABLE_KEYS`, `extractedKeys`, `mergeExtractedProfile`, `isProfileEmpty`) live in `lib/profile.ts`.

**Re-extract confirm (idempotency guard)** — inline in `ProfileForm` (uses the shared `Modal`, md)

- ProfileForm tracks `hasExtracted` (set once a resume is successfully read). The Extract handler is split: `handleExtract()` (sync guard) opens a confirm `Modal` ("Extract again?") if `hasExtracted`, otherwise runs `runExtraction()` (the async work). The confirm has Cancel / **Extract again** (→ `runExtraction`); its copy adapts to empty vs non-empty profile and warns edits may be replaced. Prevents an accidental (costly) second extraction.

_Imprinted 2026-06-24 (feature 08 — resume generation):_

**Optional Location field** — `RoleFields` (work + leadership) and `EducationFields` gained an optional **Location** `Field` ("Location (Optional)", placeholders "E.g. San Francisco, CA" / "E.g. Boston, MA"). Used by the generated resume's entry lines (blank = omitted). Projects have no location.

**ResumeUpload (feature 08 additions)** — the **Generate Resume from Profile** primary button is now wired (`onClick={onGenerate}`, `disabled={!canGenerate || generating}`, label → `"Generating…"` while the draft is being prepared). Below the two-button grid, when a generated resume exists, a **blue preview link** (same affordance as the uploaded-resume link: `text-info-dark hover:underline` + `ExternalLink`, label "View your generated resume (PDF)" / "Opening…") opens it. New props: `onGenerate`, `generating`, `canGenerate`, `hasGeneratedResume`, `onViewGenerated`, `viewingGenerated`.

- **08c — Edit affordance:** the generated-resume preview link now sits in a centered `flex flex-wrap items-center justify-center gap-x-4 gap-y-2` row next to a small **Edit** button (`<Button variant="secondary" size="sm" icon={<Pencil/>}>`, label → "Opening…" while a fallback draft loads). It reopens the generate modal on the stored content. Added props: `onEditGenerated`, `editingGenerated`. (`generating`/`editingGenerated` are split in ProfileForm so only the button that triggered a draft shows the spinner: `draftLoading && !editingExisting` vs `draftLoading && editingExisting`.)

**ResumeGenerateModal** — `components/profile/ResumeGenerateModal.tsx` (client, feature 08 + **08b side-by-side preview** + **08c edit/width**). The **editable review/generate modal** — opens after the draft loads (fresh draft) or directly on the stored `ResumeContent` (Edit). `Modal size="2xl"` (widened from xl) with a **two-column body** (`grid lg:grid-cols-2`): left = editable form, right = live PDF preview. `accent-accent` checkboxes, full-width footer (`Cancel` / **Generate PDF**). Optional `title` prop ("Generate resume" / "Edit resume").

- **Pattern:** transforms the incoming `ResumeContent` into an editable "form" shape (raw text for skills/bullets so typing is smooth via `useState` initializer), edits in place, transforms back to a clean `ResumeContent` on Generate (`splitComma`/`splitLines` drop empties). Deterministic fields (name, contacts, dates, locations, links) are **display-only** — only phrasing (summary, skill categories, bullets, coursework) is editable.
- **"Rewrite bullets for impact" toggle** (top, `accent-accent` checkbox + `Sparkles`): re-calls the draft route (`redraft(true)` prop → `requestResumeDraft(form, rewrite)`), shows "Rewriting…", and reseeds editable state **preserving include flags by entry id** (seed's `prev` arg). Manual text edits are replaced on rewrite (expected — it's a regenerate).
- **Skill suggestions block** (`rounded-lg border bg-surface-secondary`): GPT's add/remove advice as rows — a tag (`bg-accent-muted text-accent` for add / `bg-error/10 text-error` for remove) + skill + reason + **Apply** (`Plus`/`Check`) and **Dismiss** (`X`) icon buttons. Apply mutates the categories (add → first category; remove → strip from all); both drop the suggestion. Nothing auto-applies.
- **Section editors** (`EntryEditor` for work + leadership, `ProjectEditor`, `EduEditor`): a `divide-y` list; each row = an `accent-accent` include checkbox + a read-only title/date label + an editable bullets/coursework `<textarea>` (dimmed `opacity-60` when excluded). Skills edited as category-label + comma-items inputs.
- **Live preview pane (08b)** — right column: a page-count **badge** (`text-success` "Fits one page" / `text-warning` "N pages — trim or use Fit to one page" with `CheckCircle2`/`AlertTriangle`; or "Edited — refresh the preview" / "No preview yet"), a **Refresh** (`RefreshCw`) and **Fit to one page** (`Minimize2`) button row, then an `<iframe>` of the rendered PDF (`h-[60vh]`, in a `rounded-lg border bg-surface-secondary` frame) or an empty-state prompt. **Preview = a free server render** (`generateResumePdf` — no GPT call); render-on-demand (each is a round-trip), so any edit marks it stale (`previewStale` set in `patch` + the raw-`setState` handlers — **never a `setState`-in-effect**, which eslint's `react-hooks/set-state-in-effect` rejects). **Fit to one page** sends `autoFit:true`; the route steps the density down and returns the chosen one. Footer shows the current `Layout: {Standard|Compact|Ultra-compact}`. Object URL revoked on change/unmount.
- **Props:** `content` (initial draft / stored content, used once), `title?`, `redraft(rewrite)→Promise<DraftResumeResult>`, `onCancel`, `onGenerate(content, density)`, `generating`. ProfileForm owns the finalize work: `handleGenerate` (fresh) / `handleEditGenerated` (stored content, no GPT) open the modal; `handleGeneratePdf(content, density)` finalizes — straight to `finalizeGenerate` on a first generation, or via the keep-both confirm when a generated resume already exists. `finalizeGenerate` renders at that density + uploads + opens the blob (object-URL) and closes the modal.

**Keep-both confirm (08c)** — inline in `ProfileForm` (shared `Modal`, md, stacked over the generate modal). Shown only when finalizing while a generated resume already exists. Body: a prompt + two stacked full-width buttons — **Replace previous resume** (primary, → `finalizeGenerate(…, keepPrevious=false)`, label → "Saving…") and **Keep both** (secondary, `keepPrevious=true`) — plus a `text-xs text-text-muted` note that the link always opens the latest and multi-resume management is a later phase. Closing it (X/Esc/backdrop) returns to the generate modal with edits intact.

### Find Jobs

_Imprinted 2026-06-26 (feature 09 — Find Jobs page, mock UI). All **server components, no client state** — native/uncontrolled inputs + selects, inert actions. **Page shell:** server page renders `<main className="flex-1 bg-background">` → `<div className="mx-auto w-full max-w-7xl px-6 py-8 md:px-8">` (1280px, aligns with the Navbar inner width) → `<h1 className="sr-only">Find Jobs</h1>` → a `flex flex-col gap-6` column of: SearchControls · JobFilters · table card · "Jobs by Adzuna" credit (`text-center text-xs text-text-muted`). This is the canonical **list/table page shell** — wider than the profile's `max-w-3xl`; match it for Dashboard/other list pages._

**SearchControls** — `components/find-jobs/SearchControls.tsx` (**client, controlled — feature 10**)

- Search `<Card className="flex flex-col gap-4">`. Now a `"use client"` component wrapping the row in a `<form onSubmit>`; the Job Title + Location inputs are **controlled** (`useState`); job title is required (button `disabled` until non-empty). Props `{ onSearch, loading, result, error }`. Row (`flex flex-col gap-4 md:flex-row md:items-end`): two `flex-1` field columns (label via `labelClass` + a search-prefixed input) and the **Find Jobs** `<Button type="submit" variant="primary">` whose icon swaps to a spinning `Loader2` (`animate-spin`) + label "Finding jobs…" while `loading`. **Search-prefixed input pattern:** `<span className="relative block">` + lucide `Search` (`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted`) + `<input className={`${inputClass} pl-9`}>`.
- **Conditional banner (the canonical search-result feedback pattern):** renders **only after a search** — `error` wins, else `result`. **Error banner:** `role="alert"` `flex items-center gap-2 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm font-medium text-error` + `AlertCircle`. **Success banner:** `role="status"` `… border border-success-light bg-success-lightest … text-success-foreground` + `Sparkles` + "Found N jobs and saved M strong matches." (M = score ≥ `MATCH_THRESHOLD`). New lucide icons: `Loader2`, `AlertCircle`.

**JobFilters** — `components/find-jobs/JobFilters.tsx`

- Slim filter bar — a **bespoke card** (`flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-[…] md:flex-row md:items-center`; `p-4`, not the `<Card>` `p-6`). Left: a `flex-1` search-prefixed filter input ("Filter by company or role…", `aria-label`). Right (`flex items-center gap-3`): two compact native selects — **All Matches** (all/high/low) + **Match Score** sort (score/newest/oldest). **Compact-select pattern** (`selectClass`): `appearance-none rounded-md border border-border bg-surface py-2 pl-3 pr-9 text-sm font-medium text-text-primary transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent`, wrapped in `relative` with a `ChevronDown` overlay (`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted`) — same chevron treatment as `SelectField`, but inline/unlabeled. Uncontrolled (`defaultValue`); real filtering is feature 11.

**MatchScoreBar** — `components/find-jobs/MatchScoreBar.tsx`

- Reusable inline match indicator: `inline-flex items-center gap-2` → a fixed track `h-1 w-16 overflow-hidden rounded-full bg-border-light` with a tier-colored fill (`block h-full rounded-full ${matchScoreColor(score)}` + `style={{ width: `${score}%` }}`) + the dark `text-sm font-medium text-text-primary` "{score}%". **Tier color via `lib/utils.matchScoreColor`** (≥90 `bg-success` / 80–89 `bg-info` / <80 `bg-warning`) — never hardcode. The `style` width is the one allowed inline style (a % can't be a token). Reuse for the job-details match visual (feature 12).

**JobsTable** — `components/find-jobs/JobsTable.tsx`

- Pure `<table className="w-full border-collapse text-left">` (no card — the page wraps it). Header `<tr className="border-b border-border bg-surface-secondary">`; each `<th>` = `${labelClass} whitespace-nowrap px-6 py-3 text-left`. Rows: `border-b border-border transition-colors last:border-b-0 hover:bg-surface-secondary` (the **jobs-list table hover** per ui-rules; row→details link is feature 12). Cells `px-6 py-4`: Company = `Building2` placeholder tile (`flex h-8 w-8 items-center justify-center rounded-md bg-surface-secondary` + `h-4 w-4 text-text-muted`) + `text-sm font-semibold text-text-primary` name; Role `text-sm text-text-primary`; Match `<MatchScoreBar>`; Salary `text-sm text-text-secondary`; Source badge (below); Date `text-sm text-text-muted`. **Source badge:** `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium` + tone from a `SOURCE_STYLES` map — Search `bg-accent-muted text-accent`, URL `bg-surface-secondary text-text-secondary` (ui-tokens → Source Badges).
- **Empty state (feature 10):** optional `emptyMessage` prop; when `jobs.length === 0` it renders one `<tr>` with a `<td colSpan={6} className="px-6 py-12 text-center text-sm text-text-muted">`. `FindJobsView` passes "Loading your jobs…" during the initial load and a "No jobs yet…" prompt otherwise. **Canonical full-width table empty/loading row** — reuse for any data table.

**JobsPagination** — `components/find-jobs/JobsPagination.tsx`

- The table card's footer (`flex flex-col gap-3 border-t border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between`). Left: "Showing **{from}** to **{to}** of **{total}** results" (counts in `font-medium text-text-primary`). Right (`flex items-center gap-1.5`): `<Button variant="secondary" size="sm" disabled>Previous</Button>`, page tokens (active = `variant="primary"` + `aria-current="page"`, else `secondary`; "…" gap = `px-2 text-sm text-text-muted`), `<Button variant="secondary" size="sm">Next</Button>`. Props `{from,to,total}`; page tokens `[1,2,3,"…",8]` + current page are static mock (feature 11 wires real pagination + navigation).

**Table card shell** — the `overflow-hidden rounded-2xl border border-border bg-surface shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)]` wrapping `<JobsTable>` + `<JobsPagination>` now lives in `FindJobsView` (feature 10 moved it off the page). **Use this (not `<Card>`) whenever a table/list needs full-width header bg + edge-to-edge row borders** — `<Card>`'s `p-6` would break them; `overflow-hidden` clips the header bg to the rounded corners.

_Imprinted 2026-06-26 (feature 10 — Find Jobs wired to real data). The page is now a thin server shell; all interactivity lives in `FindJobsView`._

**FindJobsView** — `components/find-jobs/FindJobsView.tsx` (`"use client"`, stateful container)

- The page-content orchestrator: owns `jobs`, `profile`, `loading`, `initialLoading`, `result`, `error`. Reads `useAuth()`; on mount loads existing jobs (`loadJobs`) + the profile (`loadProfile`, to send for scoring). `onSearch` fires `trackJobSearchStarted`, calls `discoverJobs(jobTitle, location, profile)`, then sets `jobs` + `result` (or `error`). Renders the same `flex flex-col gap-6` column the page used to (SearchControls · JobFilters · table-card shell · "Jobs by Adzuna" credit). **Pattern for wiring a mock list page to live data:** a thin server page → one `"use client"` view that loads-on-mount + mutates-on-action, passing loading/result/error down to a controlled control component. `JobFilters`/`JobsPagination` stay inert (feature 11); pagination receives real counts (`from/to/total` from `jobs.length`).

_Imprinted 2026-06-26 (feature 10b — Find Jobs as a job board: discovery ⟂ matching, filters, pagination). Discovery is ephemeral + cheap; matching is opt-in. Server-side controls refetch; client-side controls filter the current page in memory._

- **SearchControls (10b):** added the **"Match results to my resume" toggle** (default OFF) — a `<label>` with an `accent-accent` checkbox + `Sparkles` + helper copy, between the form and the banner. New props `matchEnabled`/`onMatchEnabledChange` + `initialJobTitle` (prefilled from the profile's `jobTitlesSeeking`). `SearchResult` is now `{ total, matched, strong }`; the success banner reads "Found N jobs" and, when matched, "…and matched M to your resume (S strong)." The red error banner (in place of the green) is unchanged.
- **JobFilters (10b — now `"use client"`, prop-driven + wired):** two tiers. **Server filters** (re-query Adzuna, reset to page 1): **Date Posted** select (Any/24h/3d/7d/14d/30d → `max_days_old`) + **Sort** (Most relevant/Newest/Highest salary → `sort_by`), both `disabled` while loading. **Client refinements** (filter the current page in memory): the text input (company/role) + a **Match tier** select (All/Strong ≥`MATCH_THRESHOLD`/Weak — applies only to scored rows). Same compact `selectClass` + `ChevronDown` overlay pattern. Props are all value+onChange; the full LinkedIn suite (salary/distance/job-type) is feature 11 (one-line adds here).
- **JobsPagination (10b — real paging):** prop-driven `{ page, perPage, total, onPageChange }`; returns `null` when `total<=0`; computes "X–Y of N" + a windowed page-token list (`1 … p-1 p p+1 … last`) from `total/perPage`; Prev/Next + number buttons call `onPageChange` (which refetches that Adzuna page). Active page = `variant="primary"` + `aria-current`.
- **JobsTable (10b):** the last column is now **Date Posted** (`job.postedAt`, from Adzuna `created`) — replaced "Date Found" (on a live board every result's found-time is ~now). **Match Score cell** renders a muted `—` when `job.matchScore == null` (not matched yet), else `<MatchScoreBar>`. `emptyMessage` distinguishes searching / not-yet-searched / no-results.
- **FindJobsView (10b — reworked):** holds `activeQuery`, server filters (`maxDaysOld`, `sortBy`), `page`, `discovered: DiscoveredJob[]`, `scores` (by adzunaId), `count`/`perPage`, `matchEnabled`, client refinements (`text`, `matchTier`), `loading`/`error`/`result`/`profile`. `runSearch` = discovery (always) + match (when toggle ON). Server controls refetch (reset to page 1); client controls derive the displayed `Job[]` in memory (no refetch). Starts empty with a prompt (no auto-load of persisted jobs — a Matched/Saved view is a later feature). `Job.matchScore` is now `number | null`; `Job.postedAt` added.

_Imprinted 2026-06-26 (feature 11 — full filter suite + select-&-bulk-match). The board gains a LinkedIn-grade filter set and bulk matching; no new deps, no schema change._

> **Reworked same day (feature 11b, post-`/review`).** The model is now **"broad search → client-side refine"**: only `SearchParams` (sort, distance, title-only — plus the search's title/location) re-query Adzuna; **all other filters refine the fetched page in-memory** (one pass per filter — fixes the empty-table-on-filter bug). The board **seeds its filters from the profile and auto-searches on open** with an info notice. `JobFilters` props are re-split into `search`/`onSearchChange` (re-query) + `filters`/`onFilterChange` (in-memory) + `onClearAll`; Exclude Keywords is a **live** input now. Read the 11b notes at the end of this section — they supersede the 11 prop shapes below where they conflict.

- **JobFilters (11 — slim bar + collapsible advanced panel):** the filter card is now a slim always-visible row over a toggled panel. **Top row:** the client text-filter input (`flex-1`, search-prefixed) + the **Sort** compact select + a **"Filters" `<Button variant="secondary">`** with `SlidersHorizontal` icon, `aria-expanded`, and an **active-count badge** (label → `Filters · N`). **Panel** (`flex flex-col gap-4 border-t border-border pt-4`, shown when open): a responsive `grid gap-4 sm:grid-cols-2 lg:grid-cols-3` of **server filters** (Date Posted, Employment Type, Minimum Salary, Distance — selects), **client refinements** (Experience Level, Match Score — selects), an **Exclude Keywords** text input (commits on Enter/blur, `text-xs text-text-muted` "Press Enter to apply" helper), and a checkbox cell (**Match job title only** [server], **Remote only** [client] — `accent-accent`), then a right-aligned **Clear all filters** `<Button variant="ghost" size="sm">` (disabled when no active filters). New in-file **`LabeledSelect`** helper = `labelClass` label + the compact `selectClass` (now `w-full` in the grid) + the `Chevron` overlay. Server filters grouped into a `ServerFilters` object (exported) + one `onServerChange(patch)`; exported types `MatchTier`, `ExperienceLevel`, `ServerFilters`. **Active-filter count + the collapse pattern is the canonical "advanced filters" treatment** — reuse for any future multi-filter bar.
- **JobsTable (11 — selectable):** optional leading **checkbox column** (props `selectable`, `selectedIds: Set<string>`, `onToggleSelect`, `allSelected`, `onToggleSelectAll`, `selectionDisabled`). Header cell = select-all checkbox (`w-px`, disabled when no rows); each row gets a per-row checkbox (`h-4 w-4 accent-accent align-middle`). Empty-row `colSpan` adapts (`selectable ? 7 : 6`). When `selectable` is false the table is identical to 10b. **Canonical selectable-table pattern.**
- **SelectionBar** — `components/find-jobs/SelectionBar.tsx` (`"use client"`). Bulk-match action bar rendered **inside the table-card header** (above `JobsTable`) only when ≥1 row is selected: `flex … border-b border-border bg-surface-secondary px-6 py-3 sm:justify-between`. Left = "{n} jobs selected" (+ a `text-error` "Select up to {max}…" note when over the cap). Right = **Clear** (`ghost`/`sm`) + **Match N selected** (`primary`/`sm`, `Sparkles` icon → `Loader2` spinner + "Matching…" while busy, disabled over-limit/while matching). Props `{ count, max, matching, onMatch, onClear }`. **Canonical bulk-action bar for any selectable list.**
- **FindJobsView (11 — extended):** server filters consolidated into one `ServerFilters` state object (`DEFAULT_SERVER_FILTERS`); `runSearch(query, page, filters)` builds the `searchJobs` call from it; `handleServerChange(patch)` re-queries from page 1. New client refinements `experienceLevel` (title-keyword `EXPERIENCE_PATTERNS` regex map) + `remoteOnly` (`REMOTE_PATTERN`) added to the in-memory `filtered` derivation. Selection: `selectedIds: Set<string>` with `toggleSelect`/`toggleSelectAll` (over the **filtered/visible** rows) + `handleMatchSelected` (matches the selected `DiscoveredJob` subset ≤ `MAX_MATCH_JOBS`=20, reusing `matchJobs`); selection clears on every refetch. Separate `matching` state (bar spinner) vs `loading` (discovery/search button). `JobsTable` is `selectable` whenever there are discovered results.

_Imprinted 2026-06-26 (feature 11b — filter rework + session-expiry UX, post-`/review`)._

- **JobFilters (11b — search vs client split):** props are now `search: SearchParams` (`{ sortBy, distanceMiles, titleOnly }`) + `onSearchChange(patch)` (these **re-query**), `filters: ClientFilters` (`{ text, matchTier, experienceLevel, remoteOnly, maxDaysOld, salaryMin, employmentType, excludeKeywords }`) + `onFilterChange(patch)` (these **refine in-memory**), `onClearAll`, `disabled`. `disabled` (search in flight) greys only the **re-query** controls (Sort, Distance, Title-only); client controls stay live. **Exclude Keywords is a live input** (filters as you type — no draft/commit, no sync effect). Same slim-bar + collapsible-panel + `LabeledSelect` + active-count-badge layout as 11. Exported types: `MatchTier`, `ExperienceLevel`, `SearchParams`, `ClientFilters`.
- **FindJobsView (11b — broad-search-then-refine + profile seed + expiry):** state split into `searchParams` (re-query) + `filters` (in-memory). `runSearch(query, page, searchParams)` sends **only** title/location/page/sort/distance/title-only to Adzuna; the displayed list is `discovered` run through pure client-filter helpers (`matchesExperience` [**mid = no seniority marker**], `matchesEmployment`, `parseSalaryFloor`, `daysSince`, `REMOTE_PATTERN`, text, match tier, exclude words) then mapped to `Job[]`. **On mount** it loads the profile, seeds `filters` (experience/remote/salary via `mapExperience`/`parseSalaryExpectation`+`snapSalary`) + the search (title/location), and **auto-runs the first search** (one-shot `didInit` ref). `seededFromProfile` drives an **info notice** (`border-info-light bg-info-lightest text-info-foreground` + `Info` icon) shown until the user searches or edits a filter. `expired` results from `searchJobs`/`matchJobs` call `useAuth().markSessionExpired()` instead of an inline error. Distinct empty-message when filters (not the search) hide all rows.
- **SessionExpiredModal** — `components/auth/SessionExpiredModal.tsx` (`"use client"`). Wraps the shared `Modal` (md). Body = a reassuring paragraph + a single full-width primary **"Sign in again"** `<Button>` (`LogIn` icon). `open`/`onReauth` props; Esc/backdrop close also routes to re-auth (`Modal.onClose === onReauth`) since the session is already gone. **Rendered globally by `AuthProvider`.** Canonical pattern for forced re-auth.
- **AuthProvider (11b):** the `useAuth()` context gains **`markSessionExpired(): void`**. When set, AuthProvider renders `SessionExpiredModal`; its re-auth handler `router.replace("/login?reason=session-expired")` **before** `signOut()` (so the protected `AuthGuard` doesn't steal the redirect and drop the `reason`). Login page (`/login`) shows a friendly info notice when `?reason=session-expired`.

_Imprinted 2026-06-26 (feature 11c — Adzuna title+location only, all filtering client-side over a pool). Supersedes the 11/11b filter-tier descriptions above where they conflict._

- **JobFilters (11c — every control is client-side):** props collapse to `{ filters: ClientFilters, onFilterChange, onClearAll }` — **no `search`/`onSearchChange`/`disabled` split** (nothing re-queries; only the SearchControls title+location do). `ClientFilters` adds `sortBy` (Sort is now a **client-side sort**) and keeps text/matchTier/experienceLevel/remoteOnly/maxDaysOld/salaryMin/employmentType/excludeKeywords. **Removed the Distance and Title-only controls** (can't be honored client-side). Same slim-bar (text + Sort + Filters-toggle-with-count) + collapsible-panel + `LabeledSelect` layout; panel = Date Posted, Employment Type, Minimum Salary, Experience Level, Match Score, Exclude Keywords, Remote only. Exported types: `MatchTier`, `ExperienceLevel`, `ClientFilters`.
- **FindJobsView (11c — pool + client filter/sort/paginate):** the Adzuna call (`searchJobs({ titles, location })`) returns a **~150-job pool** held in `pool: DiscoveredJob[]`; a pure **`filterAndSort(pool, scores, filters)`** derives the displayed list (reused by render + the match handlers), then `pageDiscovered = visible.slice((page-1)*20, page*20)` → mapped to `Job[]`. **Pagination is client-side** (`JobsPagination total={visible.length} onPageChange={setPage}` — no fetch; page resets to 1 on any filter change). **On mount** it fetches jobs for **all the user's roles** (`profileTitles` = `currentTitle` ∪ `jobTitlesSeeking`, deduped, capped 3) and seeds **salary + remote + location** from the profile — **not** experience/employment (`seededFromProfile` drives the info notice). Manual search = one typed title. Match toggle / select-&-match score the **visible page** (≤`MAX_MATCH_JOBS`=20). `searchJobsPool` (the multi-title pool fetch) lives in `lib/adzuna.ts`.

> ⚠️ **`/imprint` not yet run for features 11–11d.** All the Find Jobs 11/11b/11c/11d entries here were written **by hand** during implementation; the `/imprint` skill pass (which formally captures/verifies component patterns) has NOT been run. **Run `/imprint` first next session** for `SelectionBar.tsx`, `SessionExpiredModal.tsx`, and the reworked `JobFilters.tsx` / `FindJobsView.tsx` / `JobsTable.tsx` before building feature 12. (Also tracked in `progress-tracker.md` → DO FIRST.)

_Imprinted 2026-06-26 (feature 11d — freshest-jobs baseline + experience query-expansion). Supersedes 11c where they conflict._

- **Sort dropdown (11d):** order/labels are now **Newest** (`date`, default), **Most relevant** (`relevance` — a client title-match heuristic, no API call), **Highest salary** (`salary`). The Adzuna call itself always sorts by date (freshest), so the client sort just re-orders the pool. `DEFAULT_FILTERS.sortBy = "date"`.
- **Experience Level is no longer a client filter — it's a SEARCH control (11d).** `JobFilters` is unchanged (the select still lives in the panel), but `FindJobsView.handleFilterChange` **re-queries Adzuna** when the patch touches `experienceLevel`, using `expandTitles(baseTitles, level)` (seniority-qualified title variants — junior→"junior/entry level/graduate {title}", senior→"senior/staff/lead {title}", intern/lead/mid similar; "any"→base multi-role titles). All other filter changes stay in-memory. The old title-keyword experience filter was **removed** from `filterAndSort` (Adzuna's snippet has no YoE → it was unreliable; true YoE gating is deferred to the job-details page). `FindJobsView` tracks `searchTitles`/`searchLocation` (base inputs) for the re-query + the "Most relevant" `relevanceScore`. Clear-all re-queries back to base titles if an experience expansion was active.
