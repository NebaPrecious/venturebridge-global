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

- **Language switch:** now the shared `vb-language-switch` with `tone="inverse"` (Unit 05, below).
- **Buttons on navy** (`.action`): `ion-button expand="block"`, 48 px high, `--border-radius: var(--vb-radius-md)`, `--box-shadow: none`, `text-transform: none`, `label` type style. Focus ring on `::part(native):focus-visible` and `.ion-focused::part(native)`.
  - Primary on navy (`.action-primary`): `--background: var(--vb-inverse-foreground)`, `--color: var(--vb-inverse)`.
  - Outline on navy (`.action-secondary`): `fill="outline"`, `--border-color: var(--vb-inverse-muted)`, 1 px solid, `--color: var(--vb-inverse-foreground)`.

### Language switch — `vb-language-switch` (Unit 05, web)

- **File:** `apps/web/src/app/shared/language-switch/language-switch.component.ts`
- **Inputs:** `tone`: `'inverse'` (navy Welcome screen) or `'surface'` (app bar, default). The host gets `tone-<tone>`.
- **Markup:** `.switch` with `role="group"` and `aria-label` (`common.languageSwitch`); `language-outline` icon (20 px, `aria-hidden`); two native `<button class="option">` "EN" / "FR" with `aria-pressed` and `aria-label` (`common.languageEnglish` / `common.languageFrench`); a 1 × 16 px `.divider`.
- **Styles:** `.option` is 44 × 44 px min, `label` type style, focus ring on `:focus-visible`. Colours come from `--switch-muted` / `--switch-active`: `inverse-muted` / `inverse-foreground` on navy, `text-muted` / `text-primary` on surface.
- **Behaviour:** `LanguageService.setLanguage()`: stores `vb.lang`, sets `<html lang>`.

### App bar — `vb-app-bar` (Unit 05, web)

- **File:** `apps/web/src/app/shared/app-bar/app-bar.component.ts`
- **Inputs:** `backHref` (`string | null`, default none): shows `ion-back-button` (`chevron-back`, no text, `aria-label` `common.back`, 44 × 44 px) going there when there is no history. `titleKey` (optional): an `ion-title` in the `section-heading` style.
- **Markup:** `ion-header.app-bar` (no shadow) → `ion-toolbar` (`surface` background, 1 px `border` bottom, 56 px min) → back button, title, `vb-language-switch slot="end" tone="surface"`.
- **Used in:** every auth page and Home.

### Notice — `vb-notice` (Unit 05, web)

- **File:** `apps/web/src/app/shared/notice/notice.component.ts`. Web only for now; it moves to `libs/ui` with `vb-icon` when the admin app needs it (Unit 09), because Ionicons outline icons need Ionic's styles.
- **Inputs:** `tone`: `info` (default), `success`, `warning`, `error`, `neutral`. The host class is `notice notice-<tone>`.
- **Role:** `alert` for `error` and `warning` (announced at once), `status` otherwise.
- **Icon** (20 px, `aria-hidden`): `information-circle-outline` (info, neutral), `checkmark` (success), `alert-circle-outline` (warning), `close-circle-outline` (error).
- **Styles:** `body-small` type, `--vb-space-3` / `--vb-space-4` padding, `radius-md`. Background `--vb-<tone>-light`, text `--vb-<tone>-foreground`.
- **Action slot:** put a button with the `vbNoticeAction` attribute inside, e.g. `<ion-button vbNoticeAction class="vb-button vb-button-ghost" size="small">Try again</ion-button>`; it sits under the text.

### Form and page classes (Unit 05, web, `apps/web/src/theme/forms.scss`)

Global classes, loaded once from `styles.scss`. Tokens only.

- **Page:** `.vb-page` (column, `space-6` gap, max 560 px, `space-6` / `space-4` padding plus the safe-area bottom). `.vb-page-intro` (column, `space-2` gap) holds `.vb-eyebrow` (`eyebrow`, `steel-text`, uppercase) and `.vb-page-heading` (`page-heading`, `text-primary`, the only `h1`).
- **Text:** `.vb-body` (`body`, `text-primary`, long words wrap), `.vb-body-small` (`text-secondary`), `.vb-caption` (`caption`, `text-muted`).
- **Layout:** `.vb-form` (column, `space-4` gap; put the submit button inside it, after the fields), `.vb-actions` (column, `space-3` gap), `.vb-centered` (a centred spinner).
- **Input:** `ion-input.vb-input` with `fill="outline"` and `labelPlacement="stacked"`: 48 px min, `surface` background, `border-strong` 1 px border, `radius-md`, `steel` focus highlight, `error` when invalid. Label `label` / `text-secondary`; helper `caption` / `text-muted`; error `caption` / `error`. Always bind `[errorText]` through the `fieldErrorKey` pipe and `helperText` from i18n.
- **Buttons:** `ion-button.vb-button` (48 px min, `label` type, `radius-md`, no shadow or uppercase, focus ring on `::part(native)`), plus one of `.vb-button-primary` (`primary` / `primary-foreground`), `.vb-button-secondary` (`surface`, 1 px `border-strong`, `text-primary`) or `.vb-button-ghost` (transparent, `steel-text`). `expand="block"` on full-width buttons. While busy: `[disabled]`, `aria-busy` and a 20 px `ion-spinner` with an `aria-label` instead of the text.
- **Password field:** an `ion-button.vb-password-toggle` in `slot="end"` of the input, `fill="clear"`, text "Show" / "Hide" (`common.show` / `common.hide`), `aria-label` `common.showPassword` / `common.hidePassword`, `aria-pressed`. 44 × 44 px min, `steel-text`. Used instead of `ion-input-password-toggle`, whose labels cannot be translated.
- **Sentence link:** `p.vb-link-line` with an `<a routerLink>`: `body-small`, `text-secondary`; the link is `steel-text`, 600, underlined, 44 px tall, focus ring.
- **Role tiles** (Create account): `fieldset.vb-fieldset` → `legend.vb-role-legend` → `ion-radio-group.vb-role-group` (two columns, `space-3` gap) of `ion-radio.vb-role-tile` (56 px min, 1 px `border-strong`, `radius-md`; checked: `steel` border and `steel-light` background; label wraps). The error under it is `p.vb-role-error` (`caption`, `error`).
