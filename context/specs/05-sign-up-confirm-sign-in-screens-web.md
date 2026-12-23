# Unit 05: Sign-up, Confirm and Sign-in Screens (Web)

## Goal

On a phone-width browser, a new person can, in French or English:

1. create an account
2. open the confirmation link from Mailpit
3. sign in
4. reach an empty home placeholder, and sign out again

The web app talks to the Unit 02–04 API through a dev proxy. It does this with one HTTP interceptor, one session store and a set of route guards. A Playwright test runs the whole flow.

Boundary: **Web**. This covers `apps/web`, the `vb-notice` component it introduces in `libs/ui`, its strings in `libs/shared/i18n`, and the new `apps/web-e2e` project.

The one API-side change is the local port (decision 2 below). The API code does not change.

Out of scope:

- forgot and reset password, Profile, the tab bar and theme toggle (Unit 07)
- identity upload (Unit 14)
- changing email or phone (Unit 06/07)

## Decisions for this unit (user, 2026-12-23)

| Question | Answer |
| --- | --- |
| Browser for Playwright | **The installed Google Chrome** (`channel: 'chrome'`). No browser download. A CI setup later needs Chrome, or a switch to Playwright's Chromium. |
| Local API port | **3001.** Port 3000 is used by another local project. Update `PORT` in `.env.example` and the user's `.env`, the dev proxy, `auth.http` and the docs. |
| Home placeholder | **Greeting and Sign out.** It shows "Hello, {name}", the role, a "more is coming" line and a Sign out button. Profile replaces the button in Unit 07. |
| Confirmation link opened while signed out | **A "Your email is confirmed" screen with a Sign in button.** The button opens sign-in with the email already filled in. If the person is already signed in, the button says Continue and goes home. |

**Agent decisions (within existing rules):**

- **Routes.**
  - The Welcome screen moves from `/` to `/welcome`, as in `project-overview.md`.
  - `/` redirects to `/home` when signed in and to `/welcome` otherwise.
- **`/verify-email` has two pages:**
  - With a `token` query parameter, it is **Confirm email**. The emailed link is `WEB_APP_ORIGIN/verify-email?token=…` (Unit 03).
  - Without one, it is **Check your inbox**. The interceptor sends `403 auth.emailNotVerified` there (`code-standards.md`).
  - A `canMatch` guard picks the page.
- **After sign-up, the person is not signed in** (Unit 02). The address they used is kept in `sessionStorage` as `vb.pendingEmail`, so Check your inbox can show it and resend to it. It is removed on sign-in and goes when the tab closes. It is never put in a URL.
- **Signing in with an unconfirmed email** goes to Check your inbox. The API allows the sign-in (Unit 04), and the flow says the account can do nothing else until the link is opened.
- **Submit buttons on forms sit at the end of the form**, as in the spec mockup, not in a sticky footer. This keeps the phone keyboard from covering a field as the person moves through the form. Single-action screens without a form (Confirm email, Check your inbox) keep their buttons in the content as well, for the same layout.
- **There is no big illustration icon** on Check your inbox and Confirm email. `ui-context.md`'s icon list has no envelope, and adding one needs approval. Notices keep their usual icons.
- **Request timeout:** 30 seconds. A timeout shows the same connection message as being offline.

## Design

Every screen:

- uses the 560 px centred column with 16 px gutters on `background` (`ui-context.md` → Layout)
- works at 360 px with no horizontal scroll
- is checked in light and dark mode, in French and English

### App bar (`vb-app-bar`, `apps/web/src/app/shared/app-bar/`)

The app bar is 56 px high, on `surface`, with a 1 px bottom `border`. Its parts:

- **Start:** `ion-back-button` with the `chevron-back` icon. It has a `defaultHref` input, and its accessible name comes from `common.back`.
- **Middle:** a title in the Section heading style, from the `titleKey` input (optional).
- **End:** the language switch (below).

It is used on Sign up, Sign in, Check your inbox, Confirm email and Home. Home has no back button.

### Language switch (`vb-language-switch`, `apps/web/src/app/shared/language-switch/`)

- This is the Welcome screen's EN | FR control, moved into a component with a `tone: 'inverse' | 'surface'` input.
  - `inverse` keeps the Welcome look.
  - `surface` uses `text-muted` for the inactive language and `text-primary` for the active one.
- The Welcome screen uses it with no visible change.
- `aria-pressed` and the `welcome.language*` labels stay. The keys move to `common.language*`.

### Notice (`vb-notice`, `libs/ui`, new)

- A box with a 20 px leading icon and projected content, with `radius-md` and 12 px × 16 px padding.
- `tone` input: `info | success | warning | error | neutral`.
  - The background is `<tone>-light` and the text is `<tone>-foreground`.
  - `neutral` uses `neutral-light` and `neutral-foreground`, with `information-circle-outline`.
- Icons:
  - `information-circle-outline` for info and neutral
  - `checkmark` for success
  - `alert-circle-outline` for warning
  - `close-circle-outline` for error
- `error` and `warning` notices have `role="alert"`; the others have `role="status"`.
- The icon is `aria-hidden`.
- An optional `action` slot holds a "Try again" button.
- Ionicons are registered inside the component, so `libs/ui` stays self-contained.

### Forms (shared styling in `apps/web/src/theme/forms.scss`)

- **Inputs:** `ion-input` with `fill="outline"` and `labelPlacement="stacked"`.
  - The label is always visible above the field; there are no placeholder-only fields.
  - Inputs are 48 px high, with a `border-strong` 1 px outline, `radius-md` and a `--vb-focus-ring` on focus.
  - Hints use `helperText`. Errors use `errorText`, which Ionic shows only once the field is touched and invalid, in `error`.
- **Password fields** have `ion-input-password-toggle` (show or hide). Its labels come from `common.showPassword` and `common.hidePassword`.
- **Primary button:** `ion-button expand="block"` with the class `vb-button-primary`, 48 px high, label style, no uppercase.
  - While busy it shows an `ion-spinner` instead of the label, keeps its width, and is disabled (`aria-busy="true"`).
- **Secondary** (`vb-button-secondary`) and **ghost** (`vb-button-ghost`) buttons follow `ui-context.md` → Variant rules.
- **Form-level errors and successes** show in a `vb-notice` above the submit button.
- **Spacing:** 16 px between fields and 24 px between sections.

### Screens

**1. Welcome** (`/welcome`, existing)

- "Create an account" now goes to `/sign-up`, and "Sign in" goes to `/sign-in`.
- The language switch becomes `vb-language-switch tone="inverse"`.
- There are no other visual changes.

**2. Create account** (`/sign-up`), following the spec mockup:

- App bar: back to `/welcome`.
- Page heading "Create your account". Body small line: "Tell us how you will use VentureBridge Global."
- **Role:** an `ion-radio-group` shown as two side-by-side tiles (`radius-md`, `border-strong`; selected: `steel` border and `steel-light` background), "I'm a founder" and "I'm an investor".
  - Neither is selected at first.
  - Missing gives "Choose founder or investor."
- **Full name**
  - Hint "As written on your ID card".
  - `autocomplete="name"`, `autocapitalize="words"`.
- **Email**
  - `type="email"`, `inputmode="email"`, `autocomplete="email"`.
- **Phone number**
  - `type="tel"`, `inputmode="tel"`, `autocomplete="tel"`.
  - Placeholder `+237 6 77 12 34 56`, with the hint "Used by our team to arrange meetings. Not for signing in."
- **Password**
  - `autocomplete="new-password"`, with the show/hide toggle and the hint "At least 10 characters".
- `vb-notice` (neutral): "We will email you a link to confirm your address."
- Primary button "Create account".
- A centred line: "Already registered? **Sign in**", linking to `/sign-in`.

**3. Check your inbox** (`/verify-email`, no token)

- App bar: back to `/welcome`, or no back button when signed in.
- Eyebrow "ONE MORE STEP". Page heading "Check your inbox".
- **The address to use, in this order:** the signed-in member's email, then `vb.pendingEmail`, then none.
- **With an address:**
  - Body: "We sent a confirmation link to **{email}**. Open it to activate your account."
  - Caption: "The link works for 24 hours. If you cannot find the email, check your spam folder."
  - Secondary button "Send the link again".
    - After a send, it shows a success notice: "If this address has an account waiting for confirmation, a new link is on its way."
    - The button is then disabled for 60 seconds and shows "Send again in {seconds} s", matching the API's cooldown.
- **Without an address:**
  - Body: "Enter the email address you signed up with and we will send a new confirmation link."
  - An Email field and a secondary button "Send the link".
- **Signed in:**
  - A secondary button "I have confirmed my email". It reloads `/api/me`. If confirmed, it goes to `/home`; if not, it shows a warning notice: "Your email is not confirmed yet. Open the link in the email we sent."
  - A ghost button "Sign out", which signs out and goes to `/welcome`.
- **Signed out:** a centred line "Already confirmed? **Sign in**".
- A signed-in, confirmed member who opens this page is sent to `/home`.

**4. Confirm email** (`/verify-email?token=…`)

- Before calling the API, the page reads the token and removes it from the address bar (`Location.replaceState('/verify-email')`), so it does not stay in history.
- A token that does not match `^[A-Za-z0-9_-]{43}$` goes straight to the **invalid** state, without calling the API.

| State | Heading | Text | Actions |
| --- | --- | --- | --- |
| Loading | "Confirming your email…" | Spinner | none |
| Confirmed | "Your email is confirmed" | "Your account is active. Sign in to continue." (signed out) or "Your account is active." (signed in) | Primary "Sign in" → `/sign-in` with the email filled in (router state, never the URL); or, when signed in, primary "Continue" → refreshes the session → `/home` |
| Already used (`409 auth.tokenUsed`) | "This link was already used" | "Your email is probably confirmed already. Sign in to continue." | Primary "Sign in" (signed out) or "Continue" (signed in) |
| Expired (`410 auth.tokenExpired`) | "This link has expired" | "Links work for 24 hours. We can send you a new one." | The resend form (Email field, filled in when known, and "Send a new link") |
| Invalid (`404 auth.tokenInvalid` or a malformed token) | "This link does not work" | "It may be incomplete, or a newer link has replaced it. Use the latest email, or ask for a new link." | The resend form |
| Connection failed | "Confirming your email…" | Error notice with the connection message | "Try again" calls the API again with the same token |

**5. Sign in** (`/sign-in`)

- App bar: back to `/welcome`.
- Page heading "Sign in". Body small line: "Welcome back."
- **Email**
  - Filled in from the router state (after Confirm email), otherwise from `vb.pendingEmail`.
  - `autocomplete="username"`.
- **Password**
  - `autocomplete="current-password"`, with the show/hide toggle.
- Primary button "Sign in".
- A centred line: "New to VentureBridge Global? **Create an account**".
- There is no "Forgot password" link until Unit 07 builds the screen.

**Errors (shown in an error notice above the button):**

| Response | Message |
| --- | --- |
| `401 auth.invalidCredentials` | "The email or password is incorrect." |
| `429 auth.tooManyAttempts` | "Too many attempts. Wait 15 minutes, then try again." |
| `403 auth.accountDisabled` | "This account has been disabled. Contact the VentureBridge Global team." |
| Connection | The connection message, with "Try again" |

**After a successful sign-in:**

- The page stores the member in the session and removes `vb.pendingEmail`.
- It then goes to `/home` if the email is confirmed, or to `/verify-email` if not.

**6. Home placeholder** (`/home`, signed in and confirmed)

- App bar: the title "VentureBridge Global", no back button.
- Eyebrow: the role ("FOUNDER" or "INVESTOR", from `roles[0]`). Page heading "Hello, {fullName}".
- Body: "Your account is ready. The next steps will appear here soon."
- Secondary button "Sign out": it calls `POST /api/auth/sign-out`, clears the session and goes to `/welcome`.
  - A `401` counts as already signed out.
  - A connection failure shows the connection notice and keeps the person signed in.

### Copy and keys (`libs/shared/i18n`, both languages)

| Prefix | What |
| --- | --- |
| `common.*` | back, language switch labels (moved from `welcome.*`), show/hide password, try again, sign out |
| `auth.signUp.*` | title, intro, role labels, field labels and hints, notice, submit, sign-in link |
| `auth.signIn.*` | title, intro, labels, submit, create-account link |
| `auth.checkInbox.*` | eyebrow, title, text with and without an address, hint, resend, cooldown, sent, confirmed check, not-yet notice, sign-in link |
| `auth.confirmEmail.*` | one `title` and `text` per state, and the action labels |
| `home.*` | role eyebrows, greeting, text |
| `errors.*` | `errors.connection`, `errors.generic`, one key per known API code (`errors.auth.invalidCredentials`, `.tooManyAttempts`, `.accountDisabled`, `.emailTaken`, `.tokenInvalid`, `.tokenUsed`, `.tokenExpired`, `.unauthenticated`, `.emailNotVerified`; `errors.request.rateLimited`, `.originNotAllowed`; `errors.validation.failed`; `errors.server.unexpected`), and `errors.field.<code>` for the six field codes |
| `auth.fieldErrors.*` | field-specific overrides: `role.required`, `fullName.tooShort`, `email.invalid`, `phone.invalid`, `password.tooShort`, `password.common` |

French uses typographic apostrophes (’) and a no-break space before `?`, `!` and `:`, as in the Unit 03 email copy.

## Implementation

### 1. Port and dev proxy

- `.env.example` and `.env` get `PORT=3001`. `apps/api/http/auth.http` changes to `@api = http://localhost:3001/api`.
- New `apps/web/proxy.conf.json`: `{ "/api": { "target": "http://localhost:3001", "secure": false } }`, with no `changeOrigin`.
  - The browser's `Origin` (`http://localhost:4200`) reaches the API unchanged and matches `WEB_APP_ORIGIN`.
  - Cookies stay on `localhost:4200`.
- `web:serve` `options.proxyConfig` → `apps/web/proxy.conf.json`.
- A new `e2e` serve configuration: port 4300, `proxyConfig` `apps/web/proxy.e2e.conf.json` (target `http://localhost:3002`), build target `web:build:development`.

### 2. HTTP (`apps/web/src/app/core/http/`)

- `provideHttpClient(withInterceptors([apiInterceptor]))` in `app.config.ts`. It uses the XHR backend, because upload progress in Unit 14 needs it.
- `api-error.ts`: `class ApiError extends Error`, with:
  - `kind: 'connection' | 'http'`
  - `status: number` (0 for connection)
  - `code: string` (`connection` for connection failures)
  - `fields: Partial<Record<string, FieldErrorCode[]>>`
  - `messageKey: string`
- `toApiError(error: unknown): ApiError` is a pure function:
  - `TimeoutError` or `HttpErrorResponse` with status 0 gives `connection` / `errors.connection`.
  - An `ApiErrorBody` gives its `code` and `fields`.
  - Anything else gives `server.unexpected`.
  - `messageKey` is `errors.<code>` when the code is in the exported `KNOWN_ERROR_CODES` list, otherwise `errors.generic`.
- `api.interceptor.ts` (functional) applies only to URLs starting with `/api/`:
  - It sets `withCredentials: true` and adds `timeout(30_000)`.
  - On error it throws `toApiError(...)`.
  - `401` clears the session and navigates to `/sign-in`, unless the request has the `SKIP_AUTH_REDIRECT` `HttpContextToken`.
  - `403 auth.emailNotVerified` navigates to `/verify-email`.
- `SKIP_AUTH_REDIRECT` is set on: `GET /api/me` (the session check), every `/api/auth/*` call, and sign-out.

### 3. Session (`apps/web/src/app/core/session/`)

- **`session.api.ts`:** `getMe()` and `signOut()`, both unwrapping `{ data }`.
- **`session.store.ts`** (`SessionStore`, signals):
  - `me: Signal<MeView | null>`, `isSignedIn`, `isEmailVerified`.
  - `ensureLoaded(): Promise<void>` calls `GET /api/me` once and caches the promise.
    - `401` sets `me` to null.
    - A connection error sets null and drops the cache, so the next call tries again.
  - `refresh()`, `set(me)` and `clear()`.
  - `signOut()` calls the API, treats `401` as success, and then clears.
- **`pending-email.ts`:** `readPendingEmail()`, `writePendingEmail()` and `clearPendingEmail()`, using `sessionStorage` key `vb.pendingEmail`. Each is wrapped in try/catch, because storage can be blocked.
- **Guards** (functional; each calls `ensureLoaded()` first; each only redirects):

| Guard | Rule |
| --- | --- |
| `landing.guard.ts` | `/`: `/home` if signed in, otherwise `/welcome` |
| `guest.guard.ts` | Signed out passes. Signed in and confirmed goes to `/home`; signed in and unconfirmed goes to `/verify-email`. Used on `/welcome`, `/sign-up`, `/sign-in`. |
| `auth.guard.ts` | Signed in passes, otherwise `/sign-in` |
| `email-verified.guard.ts` | Confirmed passes, otherwise `/verify-email` |
| `has-token.guard.ts` (`canMatch`) | Matches when the navigation's query has `token` (`Router.currentNavigation()`) |
| `awaiting-confirmation.guard.ts` | On Check your inbox: a signed-in, confirmed member goes to `/home` |

### 4. Routes (`app.routes.ts` and `auth/auth.routes.ts`)

```
''              canActivate landingGuard (no component)
'welcome'       guestGuard            → WelcomePage
'sign-up'       guestGuard            → SignUpPage            (auth/pages/sign-up)
'sign-in'       guestGuard            → SignInPage            (auth/pages/sign-in)
'verify-email'  canMatch hasTokenGuard → ConfirmEmailPage     (auth/pages/confirm-email)
'verify-email'  awaitingConfirmationGuard → CheckInboxPage    (auth/pages/check-inbox)
'home'          authGuard, emailVerifiedGuard → HomePage      (home/home.page)
'**'            → ''
```

Every page is lazy-loaded with `loadComponent`.

### 5. Auth data access and form helpers (`apps/web/src/app/auth/`)

- **`data-access/auth.api.ts`:** `signUp`, `signIn`, `verifyEmail` and `resendVerification`. Each returns `Observable<T>` with `{ data }` unwrapped and `SKIP_AUTH_REDIRECT` set. The request and response types come from `@vb/shared-types`.
- **`forms/field-validators.ts`:** validators that return errors named by `FieldErrorCode`, mirroring the API DTOs:

| Field | Rules |
| --- | --- |
| Role | `required` |
| Full name | trimmed, collapsed: `required`, `tooShort` (< 2), `tooLong` (> 120) |
| Email | trimmed: `required`, `tooLong` (> 254), `invalid` (Angular's email pattern) |
| Phone | `required`, `invalid` unless `normaliseCameroonPhone()` succeeds |
| Password | `required`, `tooShort` (< 10), `tooLong` (> 128). Sign-in only checks `required`. |

- **`forms/apply-field-errors.ts`:** puts an `ApiError`'s `fields` onto the matching controls as `{ [code]: true }` and marks them touched.
- **`forms/field-error-key.pipe.ts`** (`fieldErrorKey`, pure):
  - It takes a control's `errors` and the field name, and picks the first code in `FIELD_ERROR_CODES` order.
  - It returns `auth.fieldErrors.<field>.<code>` when that override exists in a static list, otherwise `errors.field.<code>`.
  - The template then translates the key.
- The sign-up request sends the full name and email as typed, the phone normalised, and the current language as `locale`. The API normalises them again.

### 6. Pages

Each is a standalone, OnPush page with `ion-header` / `ion-content`, built as described in *Design*. Every page has:

- a `busy` signal (button disabled with a spinner, so a double tap sends once)
- a `notice` signal (`{ tone, key } | null`)
- a typed `NonNullableFormBuilder` form where there is a form

Requests are subscribed with `takeUntilDestroyed`.

**`SignUpPage`:**

- An invalid submit marks every field touched and sends nothing.
- `201` → `writePendingEmail(email)` → `/verify-email`.
- `409 auth.emailTaken` → an `emailTaken` error on the email field (`errors.auth.emailTaken`: "An account already uses this email. Sign in instead.").
- `400` → field errors.
- `429` and other errors → an error notice.
- Connection → an error notice with Try again.

**`SignInPage`:**

- On success, behaves as described under Screens.
- A `400` shows field errors. The other errors are in the table under Screens.

**`CheckInboxPage`:**

- The resend cooldown is a signal counting down from 60 with a 1-second `interval`, cleaned up on destroy.
- A `429 request.rateLimited` shows an error notice.

**`ConfirmEmailPage`:** the states in the table under Screens, held in one `state` signal with a typed union.

**`HomePage`:** the greeting comes from `SessionStore.me()`.

### 7. Shared components and styles

- **`vb-app-bar`, `vb-language-switch`** in `apps/web/src/app/shared/`. They are used by both the Welcome screen and the auth pages.
- **`vb-notice`** in `libs/ui/src/lib/notice/`, exported from `@vb/ui` and added to `ui-registry.md`.
- **`apps/web/src/theme/forms.scss`** (inputs, buttons and the role tiles) is loaded from `styles.scss`, so page styles stay under the 4 kB component budget.
- **Icons:** `chevron-back` is registered (app bar), and the notice registers its own. No other icons are added.

### 8. Playwright (`apps/web-e2e`, new)

- Install `@playwright/test` and `@nx/playwright` (24.1.1). Add the `@nx/playwright/plugin` to `nx.json` with `targetName: "e2e"`.
- **Project `web-e2e`:**
  - Tags `type:e2e`, `scope:web`.
  - Files: `playwright.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `src/`.
  - The ESLint module-boundary rules gain `type:e2e`, which may depend on `type:shared` only.
- **`playwright.config.ts`:**
  - Viewport 360×740, Chrome through `channel: 'chrome'`, one worker, `baseURL` `http://localhost:4300`, traces on first retry, no retries locally.
  - Two `webServer` entries, with `reuseExistingServer: false`:
    1. **The API:** `npx nx run api:build && node dist/apps/api/main.js`.
       - Environment: `PORT=3002`, `DATABASE_URL` = the test database (`venturebridge_test`), `REDIS_URL=redis://localhost:6379/2`, `WEB_APP_ORIGIN=http://localhost:4300`, `LOG_LEVEL=warn`.
       - Ready when `http://localhost:3002/api/me` answers (401 counts as up).
    2. **The web app:** `npx nx serve web --configuration=e2e`, ready at `http://localhost:4300`.
- **`global-setup.ts`:**
  - Runs `prisma migrate deploy` against the test database.
  - Truncates `sessions, email_tokens, investor_profiles, founder_profiles, users`.
  - `FLUSHDB` on Redis database 2 (used only by these tests).
  - It uses the existing `pg` and `ioredis` packages.
- **`global-teardown.ts`:** deletes Mailpit messages sent to `@e2e.example.com`.
- **`support/mailpit.ts`:** waits for the confirmation email to an address and returns the `/verify-email?token=…` link.
- **`src/sign-up-to-home.spec.ts`**, three tests, each with a fresh `@e2e.example.com` address and invented names:
  1. **English, founder:**
     - Welcome → Create an account → fill in the form → Check your inbox shows the address.
     - Open the emailed link → "Your email is confirmed" → Sign in (the email is already filled in) → Home shows "Hello, Test Founder" and "FOUNDER".
     - Sign out → Welcome.
  2. **French, investor** (locale `fr-FR`): the same flow, checking the French headings ("Créez votre compte", "Vérifiez votre boîte mail", "Votre adresse e-mail est confirmée", "Bonjour").
  3. **Signing in before confirming** lands on Check your inbox, and `/home` redirects back there.
- Every test checks there is no horizontal scroll at 360 px (`scrollWidth <= innerWidth`) on each screen it visits.
- The API e2e tests (`api:e2e`) and this suite both use the test database, so do not run them at the same time.

### 9. Unit tests (Jest)

- `toApiError`: offline, timeout, an API body with fields, a non-JSON 502, an unknown code → `errors.generic`.
- `apiInterceptor` (with `HttpTestingController`):
  - `withCredentials`
  - a 401 redirect, and no redirect with `SKIP_AUTH_REDIRECT`
  - a 403 `auth.emailNotVerified` redirect
  - a non-`/api` URL left alone
- `SessionStore`: `ensureLoaded` with 200, 401 and a connection failure (then retries), and `signOut` with a 401.
- Guards: each redirect in the table.
- `field-validators` and `fieldErrorKey`: every code, and the override list.
- `vb-notice`: tone class, role and icon.
- **Pages:**
  - `SignUpPage`: required messages on an empty submit, the success navigation and pending email, `emailTaken`, the connection notice.
  - `SignInPage`: success to home or to verify-email, each error notice.
  - `CheckInboxPage`: with an address, without one, the resend success and cooldown.
  - `ConfirmEmailPage`: each state, including a malformed token never calling the API.
  - `HomePage`: greeting and sign out.
- Welcome: its buttons link to `/sign-up` and `/sign-in`.

## Dependencies

- `@playwright/test`: end-to-end tests
- `@nx/playwright` (24.1.1): the Nx `e2e` target for `apps/web-e2e`

**Not in this unit:**

- Angular Testing Library (the existing TestBed style is kept)
- a downloaded Playwright browser
- forgot and reset password, Profile, the tab bar and the theme toggle

## Verify when done

- [ ] `npx nx run-many -t lint stylelint test build` passes. The only warning allowed is the existing web initial-bundle budget, and the bundle may not grow by more than 30 kB.
- [ ] `npx nx run api:e2e` still passes (38).
- [ ] `npx nx run web-e2e:e2e` passes all three tests, twice in a row.
- [ ] `npx prettier --check .` passes.
- [ ] By hand in the browser at 360 px, against `nx serve api` (3001) and `nx serve web` (4200):
  - [ ] Every screen in light and dark, French and English, with no horizontal scroll or clipped text.
  - [ ] Sign-up shows field errors for an empty submit and for a taken email.
  - [ ] The emailed link opens Confirm email and the token leaves the address bar.
  - [ ] The wrong password shows the error notice, and the 6th attempt shows the too-many-attempts message.
  - [ ] With the API stopped, Sign in shows the connection message with Try again.
  - [ ] Refreshing `/home` keeps the person signed in.
  - [ ] No console errors.
- [ ] No hard-coded user-facing text: every string is in `en.json` and `fr.json`.
- [ ] Context files updated:
  - `code-standards.md`: port, proxy, `web-e2e`, `type:e2e`, Playwright on the installed Chrome.
  - `architecture.md`: `vb.pendingEmail` under Browser storage, and the `/verify-email` two-page rule.
  - `ui-registry.md` (`vb-notice`), the tracker and this spec's *As built*.
- [ ] One commit, `feat(web): sign-up, confirm and sign-in screens (unit 05)`, pushed.

## As built (2026-12-23)

| Spec said | Built | Why |
| --- | --- | --- |
| `vb-notice` in `libs/ui`, exported from `@vb/ui` | `apps/web/src/app/shared/notice/` (web only) | Ionicons' outline icons rely on Ionic's CSS classes, so a CSS-mask icon in `libs/ui` cannot draw them, and the admin app must not depend on Ionic. It moves to `libs/ui` with `vb-icon` in Unit 09. |
| `ion-input-password-toggle` | A translated "Show" / "Hide" `ion-button.vb-password-toggle` in the input's end slot, with `aria-label` and `aria-pressed` | Ionic's toggle only has English `aria-label`s and no inputs to translate them. |
| Ionic components imported from `@ionic/angular` (code-standards) | Each from its own entry point (`@ionic/angular/ion-button`), `provideIonic()` in `core/ionic/` instead of `provideIonicAngular`, and an ESLint `no-restricted-imports` rule on the root | The root re-exports every component wrapper from one file, so the initial bundle grew to 783 kB. Now 504.8 kB, 43 kB below Unit 01's 547.5 kB. |
| `toApiError`: anything without the envelope is `server.unexpected` | A `502`, `503` or `504` without the API's envelope is a connection error too | With the API stopped, the dev proxy (and later the reverse proxy) answers `502`; the Verify item expects the connection message with Try again. |
| — | The email-only forms (Check your inbox, the resend form on Confirm email) have a `FormGroup` | A `<form>` without one gets no Angular form directive, so Enter submitted the page natively and put the address in the URL. |
| — | `--ion-color-step-700` set on `ion-input.vb-input` | Ionic colours helper text from a more specific selector, which showed `#4d4d4d` on the dark theme. |
| — | Page-test helpers in `apps/web/src/testing/` (excluded from the app build) | Real translations, real Ionic components and `HttpTestingController` in every page test. |
| Playwright web server `nx serve web --configuration=e2e` | Same, with `PORT=4300` in its environment | Nx loads the root `.env` into tasks, and its `PORT=3001` overrode the configuration's port. |
| — | The e2e tests wait for the Ionic page transition (one routed `.ion-page` shown) before acting, and the Welcome buttons are found as links | Ionic keeps the previous page in the DOM until the transition ends; with `routerLink`, `ion-button` renders an `<a href>`. The scroll check also measures `ion-content`'s scrolling area. |

**Results**

- `nx run-many -t lint stylelint test build`: passes for 8 projects (235 unit tests: web 142, api 41, ui 33, shared-util 15, shared-i18n 3, shared-types 1). The only warning is the web initial-bundle budget (504.8 kB of 500 kB).
- `nx run api:e2e`: 38 of 38 pass.
- `nx run web-e2e:e2e`: 3 of 3 pass, four runs in a row, on the installed Chrome. Mailpit holds no `@e2e.example.com` messages afterwards.
- `prettier --check .`: passes.
- By hand at 360 px against `nx serve api` (3001) and `nx serve web` (4200):
  - Welcome, Create account, Check your inbox, Confirm email (confirmed, used, invalid), Sign in and Home in light and dark, French and English, with no horizontal scroll.
  - Empty sign-up shows a message on every field; a taken email shows "An account already uses this email. Sign in instead." on the field.
  - The emailed link confirmed the email and the token left the address bar; Sign in had the email filled in.
  - A wrong password showed the error notice; the 6th attempt showed "Too many attempts. Wait 15 minutes, then try again."
  - With the API stopped, Sign in showed "Not sent. Check your connection and try again." with Try again.
  - Reloading `/home` kept the person signed in; Sign out returned to Welcome.
  - The console showed only the browser's own lines for expected `4xx` / `502` answers; no app errors.
