# Unit 01: Workspace and Welcome Screen

## Goal

Create the Nx workspace with the Ionic + Angular web app (`apps/web`) and three libraries (`libs/ui`, `libs/shared/i18n`, `libs/shared/util`). The app shows the navy **Welcome** screen at 360 px, in light and dark mode, and a working **EN | FR** switch changes every word on it.

Boundary: **Web** (plus the workspace root and the libraries it introduces). No API, no admin app, no Docker in this unit.

## Decisions for this unit (user, 2026-12-23)

| Question | Answer |
| --- | --- |
| Language on first visit | The first `fr*` or `en*` entry in `navigator.languages`. If there is none, French. A stored choice (`vb.lang`) always wins. |
| French tagline | « Là où les idées prometteuses rencontrent des investisseurs de confiance. » |
| "Create an account" / "Sign in" before Unit 05 | Full brand styling, **no action** on tap. No disabled state and no "coming soon" text. Unit 05 wires them. |
| Git | `git init` on `main`, one commit for this unit, then push to the remote URL the user provides. |

## Design

All values come from `context/ui-context.md`. No hex, `rgb()` or `hsl()` may appear outside `libs/ui/src/styles/_tokens.scss`.

### Welcome screen (layout from `ui-context.md` → Layout Patterns → Web app)

```
┌──────────────────────────── 360 px ───────────────────────────┐
│ safe-area top                                                 │
│                                         [🌐 EN | FR ]  ← top right, 44 px high
│                                                               │
│   (logo, 48 px wide)                                          │
│                                                               │
│   VentureBridge          ← Display, Fraunces 600, 32/38       │
│   Global                 ← same line style, colour --vb-gold  │
│                                                               │
│   Where promising ideas meet trusted investors.               │
│                          ← Body 16/24, --vb-inverse-muted     │
│   ───────  (64 × 2 px rule, --vb-gold)                        │
│                                                               │
│                     (flexible space)                          │
│                                                               │
│   ┌───────────────────────────────────────────────────────┐   │
│   │              Create an account                        │   │ 48 px, primary-on-inverse
│   └───────────────────────────────────────────────────────┘   │
│   ┌───────────────────────────────────────────────────────┐   │
│   │                  Sign in                              │   │ 48 px, outline-on-inverse
│   └───────────────────────────────────────────────────────┘   │
│ safe-area bottom + 24 px                                      │
└───────────────────────────────────────────────────────────────┘
```

| Element | Spec |
| --- | --- |
| Page background | `--vb-inverse` over the full viewport (both modes, as in `ui-context.md`). `ion-content` gets `--background: var(--vb-inverse)`. |
| Content column | Max width 560 px, centred, side padding `--vb-space-4` (16 px), top padding `--vb-space-12` (48 px) below the language switch row. |
| Language switch | Top-right. An `ion-icon` `language-outline` (20 px, `--vb-inverse-muted`, `aria-hidden`), then two buttons, "EN" and "FR", separated by a 1 px × 16 px `--vb-inverse-muted` divider. Each button is at least 44 × 44 px, Label style (14/20, 600). Active: `--vb-inverse-foreground` with `aria-pressed="true"`. Inactive: `--vb-inverse-muted` with `aria-pressed="false"`. Group `role="group"` with `aria-label` from i18n (`welcome.languageSwitch`). |
| Logo | `vb-logo` (libs/ui). The bridge mark from the spec cover: arch and three pillars in `--vb-gold`, deck in `--vb-inverse-foreground`. 48 × 36 px. `role="img"` with `aria-label` "VentureBridge Global". |
| Title | `h1`, Display style: Fraunces 600, 32 px / 38 px, letter-spacing -0.01em, `--vb-inverse-foreground`. "VentureBridge" on line 1, "Global" on line 2 in `--vb-gold` (gold on navy is allowed by ui-context invariant 3; it is large text at ≥ 3:1). Same in both languages; the brand name is not translated. Margin top `--vb-space-6`. |
| Tagline | `p`, Body style (16/24, 400), `--vb-inverse-muted`, max 32 ch wide, margin top `--vb-space-4`. |
| Gold rule | `div`, 64 × 2 px, `--vb-gold`, margin top `--vb-space-6`, `aria-hidden`. |
| Buttons area | Pushed to the bottom with flex. Gap `--vb-space-3` (12 px). Bottom padding `--vb-space-6` + `env(safe-area-inset-bottom)`. Full width of the column. |
| "Create an account" | `ion-button expand="block"`, 48 px high, `--vb-radius-md`, Label style. **Background `--vb-inverse-foreground`, text `--vb-inverse`.** No action. |
| "Sign in" | `ion-button expand="block" fill="outline"`, 48 px high, `--vb-radius-md`, 1 px border `--vb-inverse-muted`, text `--vb-inverse-foreground`, transparent background. No action. |
| Focus | Every button shows `--vb-focus-ring` on keyboard focus (`:focus-visible`). |

**Correction to `ui-context.md`:** it says the primary welcome button uses "`inverse-foreground` background, `primary` text". In dark mode `--vb-primary` is `#E3EAF3`, which would be almost invisible on `#EEF2F7`. This unit uses **`--vb-inverse` text** instead, which measures 16.5:1 in light and 16.9:1 in dark. Update that one sentence in `ui-context.md` (Layout Patterns → Web app → Welcome screen). No token values change.

### Light and dark

- The Welcome screen is navy in both modes. Only the token values change: `--vb-inverse` goes from `#0B1F3A` to `#06101D`, and the text tokens from their light to their dark values.
- `ThemeService` and the inline script follow the system setting. There is no toggle in this unit (it comes in Unit 07), but a stored `vb.theme` of `light` or `dark` is respected.

### Copy (i18n keys)

| Key | `en` | `fr` |
| --- | --- | --- |
| `app.name` | VentureBridge Global | VentureBridge Global |
| `welcome.tagline` | Where promising ideas meet trusted investors. | Là où les idées prometteuses rencontrent des investisseurs de confiance. |
| `welcome.createAccount` | Create an account | Créer un compte |
| `welcome.signIn` | Sign in | Se connecter |
| `welcome.languageSwitch` | Choose language | Choisir la langue |
| `welcome.languageEnglish` | English | Anglais |
| `welcome.languageFrench` | French | Français |
| `welcome.logoLabel` | VentureBridge Global | VentureBridge Global |

The EN and FR buttons show the visible labels "EN" and "FR" (not translated), with `aria-label` from `welcome.languageEnglish` and `welcome.languageFrench`.

## Implementation

### 1. Workspace

- Create an Nx 24 workspace (`--preset=apps --pm=npm --nxCloud=skip`) in a scratch folder, then move it into the project root next to `context/`, `spec/` and `CLAUDE.md`. Do not touch those existing files.
- Root `package.json`: `"name": "venturebridge-global"`, `"private": true`. Scripts:
  - `start` → `nx serve web`
  - `build` → `nx run-many -t build`
  - `test` → `nx run-many -t test`
  - `lint` → `nx run-many -t lint stylelint`
  - `format:check` → `prettier --check .`
- `.prettierrc`: `{ "printWidth": 110, "singleQuote": true, "trailingComma": "all", "semi": true }`. `.prettierignore` excludes `spec/`, `context/`, `*.pdf`, `dist`, `coverage`, `.nx`, `.angular`.
- `tsconfig.base.json` `compilerOptions` must include `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`, and these path aliases:
  - `@vb/ui` → `libs/ui/src/index.ts`
  - `@vb/shared-i18n` → `libs/shared/i18n/src/index.ts`
  - `@vb/shared-util` → `libs/shared/util/src/index.ts`
- `.gitignore`: Nx defaults plus `node_modules`, `dist`, `coverage`, `.nx/cache`, `.nx/workspace-data`, `.angular`, `.env`, `.env.*` (but not `.env.example`).
- `.editorconfig`: 2 spaces, LF, UTF-8, final newline.

### 2. `apps/web` (Ionic + Angular)

- Generate with `@nx/angular:application`, using: `--directory=apps/web`, `--name=web`, `--prefix=vb`, `--style=scss`, `--standalone`, `--routing`, `--unitTestRunner=jest`, `--e2eTestRunner=none`, `--bundler=esbuild`, `--ssr=false`, `--tags=type:app,scope:web`.
- Change detection: keep `zone.js`, using `provideZoneChangeDetection({ eventCoalescing: true })`. `@ionic/angular` 9 lists `zone.js` as a peer dependency.
- `app.config.ts` provides:
  - `provideIonicAngular({ mode: 'md' })`. One look on every phone, so there is only one style to test.
  - `provideRouter(routes)`.
  - Transloco (section 5).
  - An app initializer that calls `ThemeService.init()` and `LanguageService.init()`.
- `app.component`: `<ion-app><ion-router-outlet /></ion-app>`.
- `app.routes.ts`:
  - `''` → `loadComponent` of `WelcomePage`.
  - `'**'` → redirect to `''`.
- `index.html`:
  - `lang="fr"`, corrected at runtime by `LanguageService`.
  - `<title>VentureBridge Global</title>`.
  - `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
  - `<meta name="theme-color">` is not hard-coded. `ThemeService` sets it from `--vb-inverse`.
  - The **inline theme script** (section 4) in `<head>`, before the styles.
- `styles.scss`:
  - Imports `@fontsource-variable/fraunces`, `@fontsource-variable/plus-jakarta-sans`, `libs/ui/src/styles/tokens` and `apps/web/src/theme/ionic`.
  - Imports Ionic core CSS: `@ionic/angular/css/core.css`, `normalize.css`, `structure.css`, `typography.css`.
  - Sets `body` to `font-family: var(--vb-font-sans)` and `background: var(--vb-background)`.
- Register only the `language-outline` icon, with `addIcons({ languageOutline })` from `ionicons/icons` in `app.config.ts` or the page.

### 3. Design tokens (`libs/ui`)

- Generate `libs/ui` with `@nx/angular:library`: `--directory=libs/ui`, `--name=ui`, `--prefix=vb`, `--standalone`, `--unitTestRunner=jest`, `--tags=type:ui,scope:shared`, `--importPath=@vb/ui`.
- `libs/ui/src/styles/_tokens.scss`:
  - Every token in `ui-context.md` (Colour Tokens, Border Radius, Spacing, Elevation and Motion) as CSS custom properties with the exact light values on `:root`.
  - The dark values, repeated in two places: under `:root.vb-dark`, and under `@media (prefers-color-scheme: dark) { :root:not(.vb-light) { … } }`.
  - Also define:
    - `--vb-font-serif: 'Fraunces Variable', Georgia, 'Times New Roman', serif`
    - `--vb-font-sans: 'Plus Jakarta Sans Variable', system-ui, 'Segoe UI', Roboto, sans-serif`
  - `--vb-focus-ring`: `0 0 0 3px color-mix(in srgb, var(--vb-steel) 40%, transparent)`.
  - `@media (prefers-reduced-motion: reduce) { :root { --vb-duration: 0ms; } }`
- `libs/ui/src/styles/_type.scss`: `@mixin vb-type($style)` for `display`, `page-heading`, `section-heading`, `card-title`, `body`, `body-small`, `label`, `eyebrow`, `caption`, `badge`, `amount-lg`, `amount`, `amount-unit`, with the exact sizes, weights, line heights and letter spacing from `ui-context.md` → Typography. Amount styles add `font-variant-numeric: tabular-nums`.
- `apps/web/src/theme/ionic.scss` maps onto Ionic, with each colour's `-rgb`, `-contrast`, `-contrast-rgb`, `-shade` and `-tint` defined from tokens (`-rgb` values are the only place `rgb` triplets appear, and they live in `_tokens.scss` as `--vb-*-rgb`):
  - `--ion-background-color: var(--vb-background)`
  - `--ion-text-color: var(--vb-text-primary)`
  - `--ion-border-color: var(--vb-border)`
  - `--ion-font-family: var(--vb-font-sans)`
  - `--ion-color-primary` from `--vb-primary`
  - `--ion-color-secondary` from `--vb-steel`
  - `--ion-color-danger` from `--vb-error`
  - `--ion-color-success` from `--vb-success`
  - `--ion-color-warning` from `--vb-warning`
- `libs/ui/src/lib/logo/logo.component.ts` (`vb-logo`): inline SVG, viewBox `0 0 40 30`, OnPush, with `aria-label` from an `input.required<string>()` called `label`. Paths, taken from the spec cover:
  - arch `M3 24 Q20 -4 37 24` (stroke `var(--vb-gold)`, width 2.6)
  - deck `M1 24 H39` (stroke `var(--vb-inverse-foreground)`, width 2.6)
  - pillars `M11 24 V13.5 M20 24 V10 M29 24 V13.5` (stroke `var(--vb-gold)`, width 1.6)
  - all with round line caps
- `libs/ui/src/index.ts` exports `LogoComponent`.
- **Token test** `libs/ui/src/styles/tokens.spec.ts`:
  1. Reads `context/ui-context.md` and parses every table row shaped `` | `--vb-…` | `<light>` | `<dark>` | `` and `` | `--vb-radius-…` | <value> | ``.
  2. Reads `_tokens.scss` and parses the `:root` block and the `:root.vb-dark` block.
  3. Fails if any token in the doc is missing from the SCSS, or has a different value, in either mode.
  4. Fails if the `@media (prefers-color-scheme: dark)` block differs from the `:root.vb-dark` block.
  5. Computes the WCAG contrast for every pair in ui-context *Measured contrast* plus `text-primary`/`background`, `text-primary`/`surface` and `text-secondary`/`surface`. It also checks the two welcome pairs: `inverse` on `inverse-foreground`, and `inverse-muted` on `inverse`. Fails below 4.5 (text) or 3.0 (`border-strong` and gold on inverse), in both modes.

### 4. Theme (`apps/web/src/app/core/theme/`)

- **Inline script in `index.html`, about 10 lines.**
  - It reads `localStorage['vb.theme']` inside `try/catch`.
  - `'dark'` adds class `vb-dark` to `<html>`.
  - `'light'` adds `vb-light`.
  - Anything else adds nothing, so the CSS media query decides.
  - This prevents a light flash on dark phones.
- **`ThemeService`** (`providedIn: 'root'`):
  - `preference` is a signal of `'system' | 'light' | 'dark'` (read from storage, default `'system'`).
  - `resolved` is a computed signal of `'light' | 'dark'`, using `matchMedia('(prefers-color-scheme: dark)')`, which it listens to for changes.
  - `init()` applies the classes, and updates `<meta name="theme-color">` to the computed value of `--vb-inverse`.
  - `setPreference(p)` writes storage (in `try/catch`) and reapplies. It is used in Unit 07, but tested now.
- Unit test with a mocked `matchMedia` and `localStorage`. It covers: system to dark when the media query matches; a stored `light` overrides a dark system; storage that throws falls back to system.

### 5. Language (`libs/shared/util`, `libs/shared/i18n`, `apps/web/src/app/core/i18n/`)

- **`libs/shared/util`:**
  - Generate with `@nx/js:library` (`--directory=libs/shared/util`, `--name=shared-util`, `--bundler=none`, `--unitTestRunner=jest`, `--tags=type:shared,scope:shared`, `--importPath=@vb/shared-util`).
  - Contents: `pickInitialLanguage(stored: string | null, browserLanguages: readonly string[]): AppLanguage`.
    - It returns `stored` if it is `'fr'` or `'en'`.
    - Otherwise it returns the primary subtag of the first `browserLanguages` entry starting with `fr` or `en` (case-insensitive, e.g. `fr-CM` → `fr`, `EN-us` → `en`).
    - Otherwise it returns `'fr'`.
  - `export const APP_LANGUAGES = ['fr', 'en'] as const; export type AppLanguage = (typeof APP_LANGUAGES)[number];`.
  - The test covers: stored wins; `['de-DE','en-GB']` → `en`; `['de']` → `fr`; `[]` → `fr`; `['fr-CM']` → `fr`; stored `'es'` is ignored.
- **`libs/shared/i18n`:**
  - Generate with `@nx/js:library` (`--name=shared-i18n`, `--bundler=none`, `--unitTestRunner=jest`, `--tags=type:shared,scope:shared`, `--importPath=@vb/shared-i18n`).
  - Contents: `src/lib/en.json` and `src/lib/fr.json` with the keys in the Copy table, nested (`{ "welcome": { "tagline": … } }`).
  - `src/index.ts` exports `loadTranslation(lang: AppLanguage)`, which returns `import('./lib/fr.json')` or `import('./lib/en.json')` through an exhaustive switch.
  - **Parity test:** both files have exactly the same set of key paths, and no value is empty.
- **Web (`core/i18n/`):**
  - `TranslocoHttpLoader` is replaced by a `BundledTranslocoLoader` that calls `loadTranslation`. The files are bundled, so there is no network request for translations.
  - Transloco config:
    - `availableLangs: ['fr', 'en']`
    - `fallbackLang: 'fr'`
    - `reRenderOnLangChange: true`
    - `prodMode: !isDevMode()`
    - a missing handler that **throws** in dev mode and returns the key in production
  - **`LanguageService`:**
    - `init()` picks the language with `pickInitialLanguage(localStorage['vb.lang'], navigator.languages)`, sets it on Transloco and on `<html lang>`.
    - `setLanguage(lang)` persists to `vb.lang` (in `try/catch`) and updates both.
    - `current` is a signal.
- All Welcome text uses the `transloco` pipe or structural directive. No literal English or French in the template, except the "EN" and "FR" codes and the brand name, which are fixed.

### 6. Welcome page (`apps/web/src/app/welcome/welcome.page.ts|html|scss`)

- Standalone, OnPush, selector `vb-welcome-page`.
- Imports `IonContent`, `IonButton` and `IonIcon` from `@ionic/angular/standalone`, `TranslocoPipe` and `LogoComponent`.
- Injects `LanguageService`. Exposes `language = languageService.current`.
- `selectLanguage(lang: AppLanguage): void` calls `setLanguage`.
- **The two main buttons have no `(click)` handler and no `routerLink`.** Unit 05 adds them.
- The SCSS uses `var(--vb-*)` and `@include vb-type(...)` only.
- Unit tests (TestBed):
  1. Renders the English copy when the language is `en`.
  2. Clicking "FR" shows « Créer un compte » and sets `aria-pressed="true"` on FR.
  3. `h1` contains "VentureBridge" and "Global".
  4. Neither main button navigates: `Router.navigate` is never called.

### 7. Linting

- ESLint flat config with:
  - `@nx/eslint-plugin` `enforce-module-boundaries`. Its `depConstraints`:
    - `type:app` → `type:ui`, `type:shared`
    - `type:ui` → `type:ui`, `type:shared`
    - `type:shared` → `type:shared` (`libs/shared/*` may only import other shared libs. In this unit they import none, except i18n importing the `AppLanguage` type from util.)
  - `typescript-eslint` `strictTypeChecked` for `*.ts`, with `parserOptions.projectService: true`.
  - `@angular-eslint` recommended plus template accessibility for `*.html`.
  - `no-restricted-syntax` banning TypeScript `enum`, and `import/no-default-export`. For the latter, use the equivalent rule if the import plugin is not present; do not add a new package just for it. Fall back to `no-restricted-exports` with `{ restrictDefaultExports: { direct: true } }`, which is built in.
- **stylelint:**
  - `.stylelintrc.json` extends `stylelint-config-standard-scss`.
  - The rule `color-no-hex: true` applies to all `*.scss`, with an `overrides` entry turning it off only for `libs/ui/src/styles/_tokens.scss`.
  - Also enable `color-named: "never"` and `function-disallowed-list: ["rgb", "rgba", "hsl", "hsla"]`, with the same `_tokens.scss` exception.
  - Add an Nx target `stylelint` (`nx:run-commands`, `stylelint "{projectRoot}/**/*.scss"`) to `web` and `ui`.

### 8. Context files to update in this unit

- `ui-context.md`: fix the one welcome-button sentence (see Design).
- `ui-registry.md`: add `vb-logo` (file path, inputs, tokens used).
- `progress-tracker.md`: In Progress, then Completed, with a session note.
- `code-standards.md`: add `jest-preset-angular`, `zone.js` and `@nx/eslint-plugin` / `eslint-config-prettier` (only if the generators add them) to Dependencies. Do not add anything else.

## Dependencies

Installed in this unit only. Versions are whatever the Nx 24.1 generators install, pinned in `package-lock.json`.

- `nx`, `@nx/workspace`, `@nx/js`, `@nx/angular`, `@nx/jest`, `@nx/eslint`, `@nx/eslint-plugin`: workspace and generators
- `@angular/*` 22.x (core, common, compiler, platform-browser, router, forms, animations), plus `@angular/build`, `@angular/cli` and `@angular/compiler-cli`: framework, added by the generator
- `zone.js`: change detection required by Ionic
- `rxjs`, `tslib`: framework runtime
- `@ionic/angular`, `ionicons`: web UI components and the language icon
- `@jsverse/transloco`: French and English at runtime
- `@fontsource-variable/fraunces`, `@fontsource-variable/plus-jakarta-sans`: self-hosted brand fonts
- `jest`, `jest-preset-angular`, `ts-jest`, `@types/jest`: unit tests (from the generators)
- `eslint`, `typescript-eslint`, `angular-eslint`, `eslint-config-prettier`: linting (from the generators)
- `prettier`: formatting
- `stylelint`, `stylelint-config-standard-scss`: SCSS linting and the no-hex rule

**Not in this unit:** NestJS, Prisma, Docker, Playwright, Angular CDK, `browser-image-compression`, `apps/admin`, `apps/api`, `libs/shared/types`.

## Verify when done

- [ ] `npx nx run-many -t lint stylelint` passes with **zero** warnings.
- [ ] `npx nx run-many -t test` passes, including:
  - the token test, which matches `ui-context.md` and passes the contrast checks in both modes
  - the language-picker tests
  - the translation parity test
  - the theme service tests
  - the welcome page tests
- [ ] `npx nx run-many -t build` passes. Note the size of the `web` production build in the report.
- [ ] `npx prettier --check .` passes.
- [ ] No TypeScript errors, and no `any`, `enum`, `!` or default exports in new code.
- [ ] `grep` finds no `#[0-9a-fA-F]{3,8}`, `rgb(` or `hsl(` in any `.scss`, `.ts` or `.html` outside `_tokens.scss`, except the `vb-logo` SVG, which uses `var()` only.
- [ ] `nx serve web`, opened in the browser at **360 × 740**:
  - [ ] The Welcome screen matches the Design table: navy background, logo, two-line title with "Global" in gold, tagline, gold rule, two 48 px buttons at the bottom, and the EN | FR switch top-right.
  - [ ] Fraunces renders the title and Plus Jakarta Sans everything else. Check the computed `font-family` in the browser.
  - [ ] Tapping **FR** changes the tagline and buttons to French, `<html lang>` becomes `fr`, and a reload keeps French. Tapping **EN** reverses it.
  - [ ] With browser language `de-DE` and no stored choice, the page opens in French. With `en-GB`, it opens in English.
  - [ ] With the dark colour scheme emulated, the dark token values apply, with no light flash on reload. `<html>` has no `vb-light` class when the preference is system.
  - [ ] Tapping "Create an account" and "Sign in" does nothing: the URL is unchanged and there are no console errors.
  - [ ] There is no horizontal scroll at 360 px, and keyboard Tab shows the focus ring on EN, FR and both buttons.
  - [ ] No console errors or warnings, including no Transloco missing-key errors.
- [ ] Desktop width (1280 px): the column stays centred at most 560 px wide, and the buttons stay at column width.
- [ ] `ui-context.md`, `ui-registry.md`, `code-standards.md` and `progress-tracker.md` are updated as listed in Implementation section 8.
- [ ] `git init -b main`, `.gitignore` respected (no `node_modules`, `dist` or `.nx/cache` committed), one commit `feat(web): workspace and welcome screen (unit 01)` with the attribution trailer, pushed to the remote the user provides.

## As built (2026-12-23)

Where the build differs from the text above, and why. Everything else was built as written.

| Spec said | Built | Why |
| --- | --- | --- |
| Import from `@ionic/angular/standalone` | Import from `@ionic/angular` | Ionic 9 (installed: 9.1.1) has no `/standalone` entry point. The package root is the standalone build. `ui-context.md` and `code-standards.md` updated. |
| Dark values written out twice | One `vb-dark-tokens` mixin, included under `:root.vb-dark` and under the media query | Same CSS output, no chance of the two copies drifting. The token test checks both includes. |
| `addIcons` in `app.config.ts` or the page | In `welcome.page.ts` | Unit tests load the page without `app.config.ts`. Each page registers the icons it uses. |
| Import the Fontsource packages in `styles.scss` | `libs/ui/src/styles/_fonts.scss` with one latin-only `@font-face` per family | `ui-context.md` asks for the latin subset only. The package CSS lists every subset, and the Fontsource SCSS mixin is deprecated and warns on every build. |
| `@use '../../../libs/ui/src/styles/…'` | `stylePreprocessorOptions.includePaths: ['libs/ui/src/styles']` on the web build, then `@use 'tokens'` | No cross-project relative paths. |
| Token test compares exact text | Compares after normalising case, spaces and trailing decimal zeros | Prettier formats `_tokens.scss` (`#F7F5F0` → `#f7f5f0`, `0.50` → `0.5`). A mutation check (one changed value) still fails 3 tests. |
| Type-checked lint on `*.ts` | On `**/src/**/*.ts` | Config files (`jest.config.cts`, `eslint.config.mjs`) are outside any tsconfig. |
| (not specified) | Spec tsconfigs use `moduleResolution: bundler` | With `node10`, type-aware lint could not resolve `@angular/core/testing` and reported every `TestBed` call as unsafe. |
| (not specified) | `@typescript-eslint/no-extraneous-class` allows decorated classes | Angular components and services can be empty decorated classes. |
| (not specified) | `.prettierignore` also skips `context/`, `spec/`, `CLAUDE.md` and `package-lock.json` | Planning documents keep their own formatting. |
| (not specified) | Removed `@angular/platform-browser-dynamic` | Deprecated, added by the generator, and unused. |

**Results:**

- 48 unit tests: tokens 32, logo 1, translations 3, language picker 4, theme service 4, welcome page 4.
- Lint (ESLint and stylelint) passes with zero warnings. A probe file confirmed stylelint rejects hex, `rgb()` and named colours.
- Production build passes. Initial bundle: **547.5 kB raw, 145 kB transferred.** That trips Angular's default 500 kB *warning* budget (not the 1 MB error budget). Ionic core is 156 kB of it, Angular core 98 kB, the router 69 kB. The budget was left unchanged; see `progress-tracker.md` → Known Issues.
- Browser at 360 × 740 and 1280 × 800, light and dark: every item in *Verify when done* checked. `de-DE` → French is covered by unit tests only, because the preview browser cannot change `navigator.languages`; `en-US` → English was checked in the browser.
- Plus Jakarta Sans renders tabular figures: with `tnum`, ten 1s and ten 8s are the same width (240 px at 40 px); without it, they differ.
