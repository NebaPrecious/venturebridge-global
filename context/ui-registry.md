# UI Registry

Living document. Updated after every component is built. Read this before building any new component — match existing patterns exactly before inventing new ones.

---

## How to Use

Before building any component:

1. Check if a similar component already exists here
2. If yes — match its exact classes
3. If no — build it following ui-context.md and ui-rules.md, then add it here

After building any component — update this file with the component name, file path, and exact classes used.

---

## Components

### Logo — `vb-logo` (Unit 01)

- **File:** `libs/ui/src/lib/logo/logo.component.ts` (exported from `@vb/ui`)
- **Inputs:** `label` (required): accessible name from i18n (`welcome.logoLabel`). The host has `role="img"` and `aria-label`.
- **Markup:** inline SVG, `viewBox="0 0 40 30"`, three paths with round caps: `.arch` (`--vb-gold`, 2.6), `.deck` (`--vb-inverse-foreground`, 2.6), `.pillars` (`--vb-gold`, 1.6).
- **Size:** 48 × 36 px (`:host`). For navy (`inverse`) backgrounds only: the deck is light.
- **Used in:** Welcome screen (`apps/web/src/app/welcome/`).

### Welcome page patterns (Unit 01, web, not shared components)

- **Language switch** (`.language` in `welcome.page.scss`): `role="group"` with an i18n `aria-label`, `language-outline` icon (20 px, `aria-hidden`), two native `<button>`s "EN" / "FR" (44 × 44 px min, `label` type style, `aria-pressed`, `aria-label` = language name), 1 × 16 px `inverse-muted` divider. Active: `inverse-foreground`; inactive: `inverse-muted`. Focus: `box-shadow: var(--vb-focus-ring)` on `:focus-visible`.
- **Buttons on navy** (`.action`): `ion-button expand="block"`, 48 px high, `--border-radius: var(--vb-radius-md)`, `--box-shadow: none`, `text-transform: none`, `label` type style. Focus ring on `::part(native):focus-visible` and `.ion-focused::part(native)`.
  - Primary on navy (`.action-primary`): `--background: var(--vb-inverse-foreground)`, `--color: var(--vb-inverse)`.
  - Outline on navy (`.action-secondary`): `fill="outline"`, `--border-color: var(--vb-inverse-muted)`, 1 px solid, `--color: var(--vb-inverse-foreground)`.
