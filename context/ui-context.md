<!-- UI context: colour tokens, typography, radius, spacing, component conventions, layout patterns and icons for VentureBridge Global. Visual source: the spec mockups (spec/) and brand colours in spec/spec.css. -->

# UI Context

**Look and feel:** trusted and premium, like a modern private bank.

- **Surfaces:** calm, warm-ivory in light mode and deep navy in dark mode.
- **Navy** gives structure and drives the primary actions.
- **Steel teal** is the supporting colour for links, focus and selection.
- **Gold** appears only as the "Screened" and "Verified" marks.
- **Typography:** editorial serif headings with a clean sans-serif body. Spacing is generous, and decoration is minimal.

**References and what we take from each:**

| Reference | What we borrow |
| --- | --- |
| Mercury / private banking | Restrained colour, strong type hierarchy, confident whitespace, nothing flashy |
| Wave / mobile-money apps | Big tap targets (48 px primary buttons), one clear action per screen, built for low-cost Android phones and slow data |
| Crowdcube / Seedrs | Listing summary cards: title, place and sector, amount in large figures, deal-type chips, visible risk notices |
| Stripe dashboard | Back office: quiet sidebar, dense readable tables, consistent status badges, detail pages with a sticky decision bar |

**Decided 2026-12-23:**

- Light **and** dark mode in version 1, following the phone setting, with a toggle in Profile (web) and in the sidebar footer (admin).
- Tokens are implemented as **CSS custom properties in SCSS**, mapped onto Ionic's theme variables.
- No Tailwind, and no other UI kit beyond Ionic (web) and Angular CDK (admin).

Every text and background pair below was checked against **WCAG 2.1 AA** with a script: at least 4.5:1 for text, and at least 3:1 for borders, focus rings and icons. A unit test repeats the check (see *Implementation*).

---

## Colour Tokens

### Surfaces, borders and text

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--vb-background` | `#F7F5F0` | `#0A1626` | Page background behind cards |
| `--vb-surface` | `#FFFFFF` | `#0F2035` | Cards, sheets, inputs, tab bar, top app bar |
| `--vb-surface-secondary` | `#F1EEE7` | `#162A43` | Hint boxes, table header row, row hover, read-only panels |
| `--vb-overlay` | `rgba(11,31,58,0.50)` | `rgba(0,0,0,0.60)` | Behind modals, bottom sheets and the admin drawer |
| `--vb-border` | `#E3DFD5` | `#243A55` | Default card borders and dividers |
| `--vb-border-light` | `#EDEAE2` | `#1B3049` | Separators inside a card (list rows, key-value rows) |
| `--vb-border-strong` | `#868C96` | `#71859F` | Input, checkbox and radio borders, dashed upload tiles (≥ 3:1) |
| `--vb-text-primary` | `#1C2430` | `#EEF2F7` | Headings, body, amounts |
| `--vb-text-secondary` | `#4A5361` | `#BAC5D3` | Labels, supporting lines, inactive tabs |
| `--vb-text-muted` | `#5F6875` | `#93A3B8` | Captions, timestamps, hints, placeholders |
| `--vb-text-disabled` | `#A3A9B2` | `#5A6B80` | Disabled controls only. Never for text people must read. |

### Brand and action colours

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--vb-primary` | `#0B1F3A` | `#E3EAF3` | Primary buttons, active bottom-tab label and icon, selected segment |
| `--vb-primary-hover` | `#15345E` | `#C8D5E5` | Primary button hover and pressed |
| `--vb-primary-light` | `#E8EDF4` | `#1D3553` | "Meeting scheduled" badge, selected list row, secondary emphasis panels |
| `--vb-primary-foreground` | `#FFFFFF` | `#0B1F3A` | Text and icons on `primary` and `primary-hover` |
| `--vb-steel` | `#2F6C7E` | `#5DB0C4` | Links, focus ring, progress bars, checked radio and checkbox, upload-done icon tile |
| `--vb-steel-hover` | `#24586A` | `#7CC3D4` | Link and steel-button hover |
| `--vb-steel-light` | `#E4EFF1` | `#12333E` | Deal-type chips, selected filter pill, completed upload tile |
| `--vb-steel-text` | `#245868` | `#8CCBDA` | Text on `steel-light`, and steel-coloured text on surfaces |
| `--vb-steel-foreground` | `#FFFFFF` | `#06222A` | Text and icons on solid `steel` |
| `--vb-gold` | `#C9A227` | `#D9B64A` | **Marks only:** the Screened shield on navy, the logo arch, a 2 px rule on navy hero panels. In light mode, solid gold is never used on light surfaces (2.4:1 on white). |
| `--vb-gold-light` | `#F7EFD6` | `#3A2F0E` | "Screened" and "Verified" badge background, risk-notice background |
| `--vb-gold-foreground` | `#6B5410` | `#EBCF7A` | Text and icons on `gold-light`, and the Screened icon on light surfaces |
| `--vb-inverse` | `#0B1F3A` | `#06101D` | Welcome hero panel, admin sidebar (both modes) |
| `--vb-inverse-foreground` | `#FFFFFF` | `#EEF2F7` | Text on `inverse` |
| `--vb-inverse-muted` | `#AEBBCB` | `#93A3B8` | Secondary text on `inverse` (sidebar section labels, hero tagline) |

### Status colours

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--vb-success` | `#1E7A4C` | `#4CC48E` | Solid success (rarely used, e.g. a toast icon) |
| `--vb-success-light` | `#E2F3E9` | `#10331F` | Success badge or notice background |
| `--vb-success-foreground` | `#17603B` | `#86DDB4` | Text on `success-light` |
| `--vb-info` | `#2B5C9E` | `#73A9EE` | Solid info |
| `--vb-info-light` | `#E6EEF8` | `#122A49` | Info badge or notice background |
| `--vb-info-foreground` | `#214C85` | `#A9C9F4` | Text on `info-light` |
| `--vb-warning` | `#B45309` | `#F0A04B` | Solid warning |
| `--vb-warning-light` | `#FCF0DC` | `#3B260E` | Warning badge or notice background |
| `--vb-warning-foreground` | `#8A430A` | `#F6C38A` | Text on `warning-light` |
| `--vb-error` | `#B42318` | `#F07467` | Solid error, destructive confirm button, field error text and border |
| `--vb-error-light` | `#FDECEA` | `#3F1714` | Error badge or notice background |
| `--vb-error-foreground` | `#912018` | `#F9A89F` | Text on `error-light` |
| `--vb-neutral-light` | `#ECEEF2` | `#1E3049` | Neutral badge background (draft, declined, closed) |
| `--vb-neutral-foreground` | `#4A5361` | `#BAC5D3` | Text on `neutral-light` |
| `--vb-on-solid` | `#FFFFFF` | `#0A1626` | Text on solid `success`, `info`, `warning`, `error` |

### Measured contrast (lowest pairs)

| Pair | Light | Dark |
| --- | --- | --- |
| `text-muted` on `surface-secondary` | 4.87 | 5.65 |
| `text-muted` on `background` | 5.18 | 7.07 |
| `steel-foreground` on `steel` | 5.89 | 6.67 |
| `on-solid` on `warning` | 5.02 | 8.51 |
| `gold-foreground` on `gold-light` | 6.30 | 8.63 |
| `border-strong` on `surface` | ≥ 3.0 | ≥ 3.0 |
| `gold` on `surface` | **2.42 (not allowed)** | passes |

---

## Status Mapping

Every status badge uses this table. Text always comes with the colour, so the colour is never the only signal.

| Entity | Status (API value) | Label (EN / FR key) | Badge background | Badge text |
| --- | --- | --- | --- | --- |
| Application | `draft` | Draft | `neutral-light` | `neutral-foreground` |
| Application | `submitted` | Submitted | `neutral-light` | `neutral-foreground` |
| Application | `under_review` | Under review | `info-light` | `info-foreground` |
| Application | `interview_scheduled` | Interview scheduled | `primary-light` | `primary` |
| Application | `approved` | Approved | `success-light` | `success-foreground` |
| Application | `rejected` | Rejected | `error-light` | `error-foreground` |
| Listing | `live` | Live | `success-light` | `success-foreground` |
| Listing | `closed` | Closed | `neutral-light` | `neutral-foreground` |
| Listing (mark) | approved listing | **Screened** + shield icon | `gold-light` | `gold-foreground` |
| Investor | verification `submitted` | Awaiting review | `warning-light` | `warning-foreground` |
| Investor (mark) | verification `approved` | **Verified** + check icon | `gold-light` | `gold-foreground` |
| Investor | verification `rejected` | Not approved | `error-light` | `error-foreground` |
| Request | `pending` | Pending | `warning-light` | `warning-foreground` |
| Request | `declined` | Declined | `neutral-light` | `neutral-foreground` |
| Request | `accepted` | Accepted | `info-light` | `info-foreground` |
| Request | `meeting_scheduled` | Meeting scheduled | `primary-light` | `primary` |
| Request | `another_meeting_needed` | Another meeting needed | `warning-light` | `warning-foreground` |
| Request | `agreed` | Agreed | `success-light` | `success-foreground` |
| Request | `not_agreed` | Not agreed | `neutral-light` | `neutral-foreground` |
| Request | `closed` | Closed | `neutral-light` | `neutral-foreground` |
| Deal type | `loan`, `profit_sharing` | Loan / Profit-sharing | `steel-light` | `steel-text` |

Gold badges are **only** "Screened" (listings) and "Verified" (investors). No other state may use gold.

---

## Typography

**Two typefaces**, self-hosted through Fontsource, with no Google Fonts request at runtime. This saves mobile data and avoids a third-party call.

| Role | Family | Package | Weights loaded |
| --- | --- | --- | --- |
| Display and page headings | **Fraunces** (serif) | `@fontsource-variable/fraunces` | Variable, used at 600 (optical size auto) |
| Everything else | **Plus Jakarta Sans** | `@fontsource-variable/plus-jakarta-sans` | Variable, used at 400, 500, 600, 700 |

- Load the `latin` subset only. It includes every French accent (é, è, ê, à, ç, ô, û, ï, œ).
- `font-display: swap`. Fallback stacks: `Georgia, 'Times New Roman', serif` for Fraunces, and `system-ui, 'Segoe UI', Roboto, sans-serif` for Plus Jakarta Sans.
- **Fraunces is used for the Display and Page heading styles only.** Never use it for body text, buttons, inputs, tables or amounts.
- Sizes are set for phones (base 16 px) and are the same in both modes. The admin uses the same scale, but with 14 px table text.

| Style | Font | Size | Weight | Line height | Letter spacing | Colour token | Used for |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Display | Fraunces | 32px | 600 | 38px | -0.01em | `text-primary` (or `inverse-foreground` on hero) | Welcome screen "VentureBridge Global" |
| Page heading | Fraunces | 24px | 600 | 30px | 0 | `text-primary` | Screen titles: "Interest requests", "Verify your identity" |
| Section heading | Plus Jakarta Sans | 18px | 700 | 26px | 0 | `text-primary` | Card titles and group headings: "The problem", "Bring with you" |
| Card title | Plus Jakarta Sans | 16px | 600 | 24px | 0 | `text-primary` | Listing title in a feed card, request card heading |
| Body | Plus Jakarta Sans | 16px | 400 | 24px | 0 | `text-primary` | Paragraphs, listing summary text |
| Body small | Plus Jakarta Sans | 14px | 400 | 20px | 0 | `text-secondary` | Supporting lines: "Bafoussam · Agriculture" |
| Label / button | Plus Jakarta Sans | 14px | 600 | 20px | 0 | `text-secondary` (labels) | Form labels, button text (button text uses the button's foreground token) |
| Eyebrow | Plus Jakarta Sans | 12px | 700 | 16px | 0.06em, UPPERCASE | `steel-text` | "STEP 2 OF 4", section kicker above a page heading |
| Caption | Plus Jakarta Sans | 12px | 500 | 16px | 0 | `text-muted` | Timestamps, hints, "Sent 2 days ago" |
| Badge | Plus Jakarta Sans | 12px | 600 | 16px | 0 | per Status Mapping | Status badges and chips |
| Amount (large) | Plus Jakarta Sans | 24px | 700 | 32px | 0 | `text-primary` | Amount needed on listing detail and application card |
| Amount | Plus Jakarta Sans | 18px | 700 | 26px | 0 | `text-primary` | Amount in feed cards and requests |
| Amount unit | Plus Jakarta Sans | 13px | 500 | 18px | 0 | `text-muted` | "FCFA needed" after the figure |

- **Amounts:**
  - Always show amounts as `3 500 000` followed by the unit (`FCFA`). Groups are separated with a non-breaking space (U+00A0), using the shared `formatFcfa()`.
  - Apply `font-variant-numeric: tabular-nums` so figures line up in lists and tables. Check that Plus Jakarta Sans renders tabular figures when the font is first added. If it does not, report it before choosing another font.
- **Line length:** keep body text at most 68 characters wide. The 560 px web column does this automatically.
- **Never use more than one weight in a single element.** Bold words inside body text use 600.

---

## Border Radius

| Token | Value | Use |
| --- | --- | --- |
| `--vb-radius-sm` | 6px | Checkboxes, small icon tiles, progress-bar ends |
| `--vb-radius-md` | 10px | Buttons, inputs, selects, radio rows, notices |
| `--vb-radius-lg` | 14px | Cards, listing cards, upload tiles, admin panels |
| `--vb-radius-xl` | 20px | Bottom sheets (top corners only), modals, the welcome hero card |
| `--vb-radius-full` | 9999px | Badges, chips, filter pills, avatars, segment control |

---

## Spacing, Elevation and Motion

| Token | Value | Use |
| --- | --- | --- |
| `--vb-space-1` | 4px | Icon to label gap inside a badge |
| `--vb-space-2` | 8px | Between chips, between label and input |
| `--vb-space-3` | 12px | Between stacked cards in a list, inside compact rows |
| `--vb-space-4` | 16px | Phone side gutter, card padding on phones, between form fields |
| `--vb-space-5` | 20px | Card padding from 768px |
| `--vb-space-6` | 24px | Between sections on a screen |
| `--vb-space-8` | 32px | Admin content padding, top of a page heading |
| `--vb-space-12` | 48px | Above and below the welcome hero block |

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--vb-shadow-sm` | `0 1px 2px rgba(11,31,58,0.06)` | `none` | Cards (dark mode relies on `border`) |
| `--vb-shadow-md` | `0 8px 24px rgba(11,31,58,0.12)` | `0 8px 24px rgba(0,0,0,0.45)` | Bottom sheets, modals, admin drawer |
| `--vb-focus-ring` | `0 0 0 3px` `steel` at 40% opacity + 1px `steel` outline | same, with dark `steel` | Every focusable element |
| `--vb-duration` | 160ms | 160ms | Hover, press, sheet open. Honour `prefers-reduced-motion: reduce` (set to 0ms). |

---

## Accent Variants and AI

| Variant | Tokens | Rule |
| --- | --- | --- |
| **Primary (navy)** | `primary`, `primary-hover`, `primary-light`, `primary-foreground` | The one main action per screen: Continue, Submit, I'm interested, Accept |
| **Supporting (steel teal)** | `steel`, `steel-hover`, `steel-light`, `steel-text`, `steel-foreground` | Links, focus, selection, progress, deal-type chips, upload complete. Never the main button. |
| **Mark (gold)** | `gold`, `gold-light`, `gold-foreground` | Screened and Verified marks, logo arch, 2 px rule on navy hero. **Never** buttons, links, errors, warnings or progress. |
| **AI** | none | VentureBridge Global has no AI features in version 1 (see `architecture.md`). Do not add AI colours, sparkle icons or "smart" badges. |

**Note:** the spec mockups show gold primary buttons. Under the agreed trusted-and-premium direction, primary buttons are navy and gold is kept for marks. To revert, only the token mapping of the primary button changes.

---

## Dark Mode Rules

- **Theme choice is one of System (default), Light or Dark.** It is stored in `localStorage` as `vb.theme` and applied by `ThemeService` before the first paint (inline script in `index.html`).
- **Web:** the toggle is in Profile. **Admin:** the toggle is in the sidebar footer. Both apps follow the phone or computer setting until the user chooses.
- **Dark surfaces are navy, never pure black.** Do not use `#000000` for any surface.
- **In dark mode, cards are separated by `--vb-border`, not shadows** (`--vb-shadow-sm` is `none`).
- **Do not invert images.** ID photos, selfies and document previews keep their real colours on `surface-secondary`.
- **The admin sidebar stays navy (`inverse`) in both modes.**
- **Check every screen in both modes at 360 px** before marking a unit done (see `ai-workflow-rules.md`, Section 7).

---

## Component Library Conventions

### What comes from where

| Need | Web app (`apps/web`) | Admin (`apps/admin`) |
| --- | --- | --- |
| Page shell, app bar, tabs, content scroll | Ionic: `ion-header`, `ion-toolbar`, `ion-tabs`, `ion-tab-bar`, `ion-content` | Own layout in `apps/admin/src/app/core/layout/` |
| Buttons, inputs, selects, checkboxes, radios, toggles | Ionic components themed via tokens (`ion-button`, `ion-input`, `ion-select`, `ion-checkbox`, `ion-radio-group`, `ion-toggle`) | `libs/ui` components (`vb-button`, `vb-text-field`, …) on native elements |
| Modals, bottom sheets, toasts | Ionic `ion-modal` (sheet breakpoints on phones), `ion-toast` | Angular CDK `Dialog` and `Overlay` |
| Tables | Not used | Angular CDK `cdk-table`, styled with tokens |
| Product components (badges, cards, amounts, notices…) | `libs/ui` | `libs/ui` |

### Shared components in `libs/ui`

All selectors use the prefix `vb-`. Each one is presentational: inputs in, outputs out, no HTTP. Each is listed in `ui-registry.md` once built.

| Component | Selector | Purpose | Key inputs |
| --- | --- | --- | --- |
| Status badge | `vb-status-badge` | Any status from the Status Mapping table | `entity`, `status` |
| Screened mark | `vb-screened-mark` | Gold "Screened" badge with shield icon | — |
| Verified mark | `vb-verified-mark` | Gold "Verified" badge with check icon | — |
| Deal-type chip | `vb-deal-type-chip` | "Loan" / "Profit-sharing" | `dealType` |
| Amount | `vb-amount` | Formatted FCFA figure with unit line | `valueFcfa`, `size: 'lg' \| 'md'`, `unitKey` |
| Card | `vb-card` | Surface container with optional header slot | `padding: 'md' \| 'lg'`, `interactive` |
| Listing card | `vb-listing-card` | Feed card: title, Screened mark, town · sector, amount, deal chips | `listing` |
| Key-value list | `vb-kv-list` | Label and value rows (meeting details, admin detail) | `items` |
| Notice | `vb-notice` | Inline message box | `tone: 'info' \| 'success' \| 'warning' \| 'error' \| 'neutral'` |
| Risk notice | `vb-risk-notice` | Legal risk warning on `gold-light`, text from `legal.*` keys | `variant: 'beforeRequest' \| 'beforeAccept' \| 'afterMeeting'` |
| Empty state | `vb-empty-state` | Icon, short text, optional action | `icon`, `textKey`, `actionKey` |
| Upload tile | `vb-upload-tile` | One document slot: empty, uploading (progress), uploaded, failed, paused | `kind`, `state`, `progress` |
| Step progress | `vb-step-progress` | "Step 2 of 4 · Identity" with steel bar | `current`, `total`, `labelKey` |
| Status timeline | `vb-status-timeline` | Application status steps (done, now, to do) | `steps` |
| Skeleton | `vb-skeleton` | Loading placeholder rows or cards | `variant`, `count` |
| Button (admin) | `vb-button` | Native button with variants | `variant: 'primary' \| 'secondary' \| 'ghost' \| 'danger'`, `busy` |

### Variant rules

- **Buttons:**
  - **Primary:** `primary` background, `primary-foreground` text, `radius-md`, 48 px high on phones, 40 px in admin, full width on phones in a footer action bar.
  - **Secondary:** `surface` background, 1 px `border-strong`, `text-primary` text.
  - **Ghost:** transparent background, `steel-text` text.
  - **Danger:** `error` background with `on-solid` text, used only for confirming a destructive admin action, such as rejecting or closing.
  - Busy state: spinner plus disabled, with the same width.
- **Tap targets:** every interactive control is at least 44 × 44 px.
- **Cards:** `surface` background, 1 px `border`, `radius-lg`, `shadow-sm` (light only), padding `space-4` (`space-5` from 768 px). Never colour a card's background. Colour goes in badges, chips and notices.
- **Inputs:**
  - `surface` background, 1 px `border-strong`, `radius-md`, 48 px high (web) or 40 px (admin), label above (never placeholder-only).
  - Focus uses `--vb-focus-ring`. Error state: `error` border, with the error text below in `error`, starting with an icon.
- **Badges and chips:** `radius-full`, padding `2px 10px`, Badge type style, with an optional 14 px leading icon.
- **Every list or section that can be empty uses `vb-empty-state`.** Every async section has a skeleton, an error notice with "Try again", and empty and filled states.

---

## Layout Patterns

### Breakpoints

| Name | Min width | Notes |
| --- | --- | --- |
| base | 0 (design at **360px**) | Low-cost Android. Everything must work here. |
| `sm` | 480px | Two buttons side by side in footer bars |
| `md` | 768px | Web content stays a centred column. Admin drawer becomes a fixed sidebar. |
| `lg` | 1024px | Admin detail pages become two columns |
| `xl` | 1280px | Admin content max width reached |

### Web app (founders and investors)

- **Column:** content is centred at most **560px** wide, with 16px side gutters, on `background`. Cards are stacked with a 12px gap, and sections are separated by 24px.
- **Welcome screen:** full-height `inverse` (navy) panel. Includes the logo (gold arch), Display title "VentureBridge **Global**" (Global in gold on navy), tagline in `inverse-muted`, and at the bottom a primary-styled button on navy (`inverse-foreground` background, `inverse` text; `primary` text would vanish in dark mode), a secondary outline button, and the EN | FR switch.
- **Top app bar:** 56px, `surface`, 1px bottom `border`. Back arrow (chevron) on the left, page title in Section heading style, and optional one ghost action on the right.
- **Bottom tab bar:** 56px plus the safe-area inset, `surface`, 1px top `border`. Four tabs per role (Founder: Listing · Requests · Meetings · Profile. Investor: Listings · Requests · Meetings · Profile).
  - Active tab: filled icon and label in `primary`, plus a 2px `primary` bar above the icon.
  - Inactive tabs: outline icon in `text-secondary`.
  - Hidden on onboarding and detail screens.
- **Footer action bar:** on screens with one main action (Continue, I'm interested, Submit for review), the button sits in a sticky footer (`surface`, top `border`, 16px padding plus safe area) so it is always reachable.
- **Onboarding:** Eyebrow "STEP n OF 4", `vb-step-progress` bar, Page heading, one task per screen, upload tiles stacked, privacy hint in `vb-notice` (neutral).
- **Listing detail:**
  - Header: title, town · sector · stage, then the large Amount, deal chips and Screened mark.
  - Below: sections "The problem", "The solution", "What the money is for", "Key figures", each in Section heading style.
  - Then `vb-risk-notice` above the footer action.
- **Lists** (feeds, requests, meetings): filter pills or segment tabs at the top (pills scroll sideways on phones and are kept in the URL query), then cards. Load more with a full-width secondary button. Three skeleton cards while loading.

### Admin back office

- **Sidebar:**
  - 240px, fixed, `inverse` background in both modes. Logo at the top.
  - Items: Applications, Investors, Listings, Requests, Meetings, Audit log, Staff, each with an icon and a count badge (`gold-light` / `gold-foreground` is **not** used here; counts use `neutral-light` / `neutral-foreground`).
  - Active item: 3px `steel` left bar plus a 10% white tint. Items the staff role cannot use are hidden, not disabled.
  - Footer: staff name, theme toggle, Sign out.
- **Below 768px:** the sidebar becomes a left drawer (`min(280px, 85vw)`) opened from a 44px Menu button in a 56px `inverse` top bar. Focus is trapped while open, and Escape closes it.
- **Content:** 32px padding (16px on phones), max width 1200px, `background`. Page header: Eyebrow (role or area) and Page heading, with filters on the right from 768px.
- **Queues:** CDK table on `surface` with `radius-lg` and a `border`.
  - Header row on `surface-secondary` with Caption-style uppercase headers.
  - 14px row text, rows separated by `border-light`, row hover on `surface-secondary`, whole row clickable.
  - Oldest first by default (spec: review queue).
- **Detail pages:**
  - Back link, Page heading with status badge.
  - Cards for the person, business and documents, two columns from 1024px.
  - The document viewer opens in a CDK dialog: full screen on phones, max 960px × 90vh on desktop, file shown on `surface-secondary`.
- **Decision bar:** Approve (primary) and Reject (secondary with `error` text, confirmed in a dialog with a danger button and a required reason). The bar is sticky at the bottom on phones and inline, right-aligned, from 768px.

---

## Icon Library

**Ionicons** (`ionicons` package, which comes with Ionic). Use it in both apps. Do not use another icon set, emoji as icons, or icon fonts.

- **Web:** `<ion-icon>` (`IonIcon`) from `@ionic/angular`. In Ionic 9 the package root is the standalone build; there is no `/standalone` entry point.
- **Admin:** the `ionicons` web component (with `CUSTOM_ELEMENTS_SCHEMA` only in the icon wrapper component `vb-icon` in `libs/ui`).
- **Register only the icons used,** with `addIcons({ … })` in each app's `app.config.ts`, so unused icons are not bundled. Never load the whole set.
- **Style:** `-outline` by default. The filled version is used only for the active bottom tab and for the Screened and Verified marks.
- **Sizes:** 20px inline and in buttons, 24px in the tab bar and app bar, 40px in empty states. Icon colour inherits the text colour (`currentColor`).
- **Accessibility:**
  - Icon-only buttons have an `aria-label` from i18n.
  - Decorative icons next to text have `aria-hidden="true"`.

| Concept | Icon |
| --- | --- |
| Listings (investor tab) / own listing (founder tab) | `storefront-outline` / `storefront` (active) |
| Requests | `paper-plane-outline` / `paper-plane` |
| Meetings | `calendar-outline` / `calendar` |
| Profile | `person-circle-outline` / `person-circle` |
| Notifications | `notifications-outline` |
| Screened mark | `shield-checkmark` |
| Verified mark | `checkmark-circle` |
| Back | `chevron-back` |
| Forward / open row | `chevron-forward` |
| Upload document | `cloud-upload-outline` |
| Take photo / selfie | `camera-outline` |
| Document | `document-text-outline` |
| Upload done / step done | `checkmark` |
| Upload failed | `refresh-outline` (Try again) |
| Waiting for connection | `cloud-offline-outline` |
| Location (town) | `location-outline` |
| Sector | `pricetag-outline` |
| Time | `time-outline` |
| Language switch | `language-outline` |
| Info notice | `information-circle-outline` |
| Warning / risk notice | `alert-circle-outline` |
| Error | `close-circle-outline` |
| Filter | `options-outline` |
| Sign out | `log-out-outline` |
| Theme toggle | `contrast-outline` |
| Admin: Applications | `folder-open-outline` |
| Admin: Investors | `people-outline` |
| Admin: Audit log | `list-outline` |
| Admin: Staff | `id-card-outline` |
| Admin: view document | `eye-outline` |
| Admin: menu (phones) | `menu-outline` |

Never use money, wallet, card or bank icons (`cash`, `wallet`, `card`, …) anywhere. The platform does not handle money, and the UI must not suggest it does.

---

## Implementation

- **Token source:** `libs/ui/src/styles/_tokens.scss`.
  - It defines every token above as CSS custom properties.
  - The light values are on `:root`.
  - The dark values live once in the `vb-dark-tokens` mixin, applied two ways: under `:root.vb-dark`, and under `@media (prefers-color-scheme: dark) { :root:not(.vb-light) { … } }`.
  - Prettier formats the file (lower-case hex, `0.5` for `0.50`). The test compares values after the same normalisation.
  - `ThemeService` sets the `vb-dark` or `vb-light` class on `<html>` from `vb.theme`.
- **Ionic mapping** (`apps/web/src/theme/ionic.scss`) maps the tokens onto Ionic's variables, for example:
  - `--ion-background-color: var(--vb-background)`
  - `--ion-text-color: var(--vb-text-primary)`
  - `--ion-color-primary: var(--vb-primary)` (with its `-contrast`, `-shade` and `-tint`)
  - `--ion-color-secondary: var(--vb-steel)`
  - `--ion-color-danger: var(--vb-error)`
  - `--ion-font-family: 'Plus Jakarta Sans Variable', system-ui, sans-serif`
  - `--ion-border-color: var(--vb-border)`
  - Ionic's `-rgb` variants are defined next to each colour.
- **Fonts:** `libs/ui/src/styles/_fonts.scss` declares one `@font-face` per family pointing at the Fontsource **latin** file only, and each app's `styles.scss` loads it with `@use 'fonts'`. Type styles are mixins in `libs/ui/src/styles/_type.scss` (`@include vb-type(page-heading)`). Apps add `libs/ui/src/styles` to `stylePreprocessorOptions.includePaths`, so files use `@use 'tokens'`, `@use 'type'`, never `../../libs/...` paths.
- **Component SCSS:** uses `var(--vb-*)` only. **No hex, rgb or hsl values outside `_tokens.scss`.** Stylelint rule `color-no-hex` is on for every other file.
- **Test:** `libs/ui/src/styles/tokens.spec.ts` parses `_tokens.scss`. It fails if any value differs from the tables in this file, or if any text pair listed in *Measured contrast* drops below its threshold in either mode.

---

## Invariants

1. Never write a hex, `rgb()` or `hsl()` colour in a component, template or feature stylesheet. Use `var(--vb-*)` tokens only.
2. Never use Ionic's default palette names (`light`, `medium`, `dark`, `tertiary`) or any framework's built-in colours. Use the mapped project tokens only.
3. Gold appears only as the Screened and Verified marks, the logo arch and the navy hero rule. Never use gold for buttons, links, progress, warnings or errors, and never use solid gold on light surfaces in light mode.
4. Every status badge follows the Status Mapping table. Every badge shows text, never colour alone.
5. Every amount uses `vb-amount` / `formatFcfa()`, tabular figures and the FCFA unit.
6. Fraunces is used only for the Display and Page heading styles.
7. Every screen is checked in light **and** dark mode, in French **and** English, at 360px.
8. All borders default to `--vb-border`. Input, checkbox and radio borders use `--vb-border-strong`.
9. Icons come only from Ionicons, registered one by one. No money, wallet or bank icons.
10. Changing any value in this file needs the user's approval (`ai-workflow-rules.md`, Section 5).
