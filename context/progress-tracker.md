<!-- Progress tracker: live build status for VentureBridge Global. Read it first at the start of every session; update it at the end of every unit (see ai-workflow-rules.md, Section 6). -->

# Progress Tracker

Update this file after every meaningful implementation change.

**Last updated:** 2026-12-23
**Overall status:** Units 01–05 of 37 complete (workspace and Welcome screen, member sign-up API, email confirmation API, sign-in and sessions API, the sign-up, confirm and sign-in screens). `library-docs.md` and `ui-rules.md` are still templates.

### How to update this file

- **Before you start a unit,** move it from **Next Up** to **In Progress** and state it in one sentence.
- **When the unit passes the Section 7 checklist in `ai-workflow-rules.md`,** move it to **Completed** with the date and the main files changed.
- Add anything you could not finish or verify to **Blocked** or **Known Issues**. Never leave it out.
- Add new undecided items to **Open Questions**. When the user decides one, move it to **Architecture Decisions** with the date.
- If the user told you to proceed without an answer, record what you assumed under **Assumptions**.
- Add a dated entry at the top of **Session Notes**. Keep the last 5 sessions and delete older ones.
- Write facts, not plans. Use dates as `YYYY-MM-DD`.

---

## Current Phase

- **Phase 1: Foundations** (`specs/00-build-plan.md` Units 01–07). The context files are written, except `library-docs.md` and `ui-rules.md`.

## Current Goal

- Next Up 1–2 (`library-docs.md`, `ui-rules.md`), then Unit 06: Password reset and account security (API).

## Context Files Status

| File | Status |
| --- | --- |
| `project-overview.md` | Done (2026-12-23) |
| `architecture.md` | Done (2026-12-23) |
| `code-standards.md` | Done (2026-12-23) |
| `ai-workflow-rules.md` | Done (2026-12-23) |
| `ui-context.md` | Done (2026-12-23). Replaces the deleted `ui-tokens.md`. |
| `progress-tracker.md` | Done (2026-12-23) |
| `specs/00-build-plan.md` | Done (2026-12-23). The build plan: 37 units in build order. |
| `build-plan.md` | Unfilled template, kept on purpose by the user (2026-12-23). **The real plan is `specs/00-build-plan.md`.** |
| `library-docs.md` | **Template, not filled** |
| `ui-rules.md` | **Template, not filled.** It is still written for Tailwind and Next.js, so rewrite it for Ionic, Angular and SCSS. |
| `ui-registry.md` | In use (2026-12-23): `vb-logo`, Welcome patterns, and Unit 05's language switch, app bar, notice and form classes. |
| `specs/spec-file-template.md` | Template for per-unit spec files (`specs/NN-<unit-name>.md`), as provided by the user. |
| `specs/01-workspace-and-welcome-screen.md` | Unit 01 spec, with an *As built* section (2026-12-23). |
| `specs/02-member-sign-up-api.md` | Unit 02 spec, with an *As built* section (2026-12-23). |
| `specs/03-email-confirmation-api.md` | Unit 03 spec, with an *As built* section (2026-12-23). |
| `specs/04-sign-in-and-sessions-api.md` | Unit 04 spec, with an *As built* section (2026-12-23). |
| `specs/05-sign-up-confirm-sign-in-screens-web.md` | Unit 05 spec, with an *As built* section (2026-12-23). |

---

## Completed

- **2026-12-14:** Product spec renamed from KolaFunds to VentureBridge Global and re-scoped (no money on the platform). Output: `VentureBridge_Global_Specification_v1.pdf`, source in `spec/`.
- **2026-12-23:** Spec decisions reconfirmed with the user, and the v1 PDF rebuilt in place. Old `KolaFunds_Specification_v1.pdf` deleted.
- **2026-12-23:** Context templates copied from `~/Development/context-driven-dev`, then these were written: `project-overview.md`, `architecture.md`, `code-standards.md`, `ai-workflow-rules.md`, `ui-context.md` and this file.
- **2026-12-23: Unit 01, Workspace and Welcome screen.** Spec: `specs/01-workspace-and-welcome-screen.md`.
  - Nx 24.1.1 workspace (Angular 22.2, Ionic 9.1, Transloco 8.4, TypeScript 6.0, Jest 30), path aliases `@vb/ui`, `@vb/shared-i18n`, `@vb/shared-util`, module-boundary tags, strict type-checked ESLint, stylelint with no colour literals outside `_tokens.scss`, Prettier.
  - Main files: `libs/ui/src/styles/_tokens.scss`, `_type.scss`, `_fonts.scss`, `tokens.spec.ts`, `libs/ui/src/lib/logo/`, `libs/shared/util/src/lib/language.ts`, `libs/shared/i18n/src/lib/{en,fr}.json`, `apps/web/src/app/core/{theme,i18n}/`, `apps/web/src/app/welcome/`, `apps/web/src/theme/ionic.scss`, `apps/web/src/index.html`.
  - Checks: `nx run-many -t lint stylelint test build` passes (48 tests), `prettier --check .` passes, browser checks at 360 px and 1280 px in light and dark, EN and FR.

- **2026-12-23: Unit 02, Member sign-up (API).** Spec: `specs/02-member-sign-up-api.md`.
  - `apps/api` (NestJS 11, webpack build): typed `AppConfig` validated at startup, global `ValidationPipe` with field codes, `ApiExceptionFilter` building every `{ error }` body, `configureApp()` shared with the e2e tests.
  - PostgreSQL 16 in Docker (`docker-compose.yml`, host port 5433, plus a `venturebridge_test` database). Prisma 7.10.1 with `@prisma/adapter-pg`; migration `member_sign_up` creates `users` (citext email), `founder_profiles`, `investor_profiles`.
  - `POST /api/auth/sign-up`: one `users` row per email, with the chosen role's profile; argon2id; SecLists 10k common-password list; `409 auth.emailTaken` also on a simultaneous duplicate.
  - New `libs/shared/types` (`@vb/shared-types`) and `normaliseCameroonPhone` in `@vb/shared-util`.
  - Checks: lint, stylelint, tests (73 unit) and builds pass; `nx run api:e2e` 12/12; `curl` checks; no personal data in logs.

- **2026-12-23: Unit 03, Email confirmation (API).** Spec: `specs/03-email-confirmation-api.md`.
  - Redis and Mailpit in Docker (localhost only). BullMQ `email` queue with the `send-auth-email` job (payload `{ userId, purpose }`; the job creates the token). `EmailProvider` with `SmtpEmailProvider` → Mailpit.
  - Migration `email_confirmation`: `email_tokens` (sha256 hash only, 24 h, single use, only the newest link works).
  - `POST /api/auth/verify-email` (200, 404 `auth.tokenInvalid`, 409 `auth.tokenUsed`, 410 `auth.tokenExpired`) and `/verify-email/resend` (always 204, 60 s cooldown).
  - Branded bilingual email from `libs/shared/i18n` (`email.*` keys), with a plain-text version. `Clock` in `src/common/clock.ts`.
  - Checks: 87 unit tests, `nx run api:e2e` 22/22, lint, stylelint, builds, Prettier; the email checked in Mailpit; no personal data in logs.

- **2026-12-23: Unit 04, Sign-in and sessions (API).** Spec: `specs/04-sign-in-and-sessions-api.md`.
  - Migration `sessions`. `POST /api/auth/sign-in` (200 with `MeView`), `/sign-out` and `/sign-out-everywhere` (204), `GET /api/me` with access levels.
  - `__Host-vb_session` (30 days, sliding, refreshed at most hourly) and `vb_device` (400 days) cookies; only sha256 hashes stored.
  - Global guards: `OriginGuard` (wrong `Origin` → 403; none allowed) → `SessionGuard` (`@Public()` to skip) → `EmailVerifiedGuard` (default on; `@AllowUnverifiedEmail()` to skip). `helmet` and `cookie-parser`.
  - Failed sign-in limits (5 per account, 20 per IP, 15 min) in Redis; sign-up and resend limited to 10 per hour per IP with `@nestjs/throttler`.
  - New-device alert email (not on the first sign-in), time in Cameroon time via `formatDateTime` in `@vb/shared-util`. Job payload is now `{ kind, userId, sessionId? }`.
  - Checks: 101 unit tests, `nx run api:e2e` 38/38, lint, stylelint, builds, Prettier; curl checks; no personal data in logs or Redis keys.

- **2026-12-23: Unit 05, Sign-up, confirm and sign-in screens (Web).** Spec: `specs/05-sign-up-confirm-sign-in-screens-web.md`.
  - API on port 3001; `nx serve web` proxies `/api` to it (`apps/web/proxy.conf.json`). `apiInterceptor` (cookies, 30 s timeout, `ApiError`, 401 → sign-in, 403 `auth.emailNotVerified` → `/verify-email`), `SessionStore` (signals, `GET /api/me` once), route guards, `vb.pendingEmail` in `sessionStorage`.
  - Screens in `apps/web/src/app/auth/pages/`: Create account, Check your inbox, Confirm email (`/verify-email?token=…`), Sign in; Home placeholder (greeting, Sign out). Shared `vb-app-bar`, `vb-language-switch`, `vb-notice` in `apps/web/src/app/shared/`; form classes in `apps/web/src/theme/forms.scss`; strings in both languages.
  - Ionic components are imported from their own entry points with `provideIonic()` (ESLint enforces it): the initial bundle is 504.8 kB, down from 547.5 kB.
  - New `apps/web-e2e` (Playwright on the installed Chrome, `type:e2e`): its own API on 3002 and web app on 4300, test database, Redis database 2.
  - Checks: 235 unit tests (web 142), `nx run api:e2e` 38/38, `nx run web-e2e:e2e` 3/3 four runs in a row, lint, stylelint, builds, Prettier; browser checks at 360 px in light and dark, FR and EN.

## In Progress

- Nothing.

## Next Up

1. Write `library-docs.md`: project usage patterns for Prisma, NestJS guards, BullMQ, the S3 presigned flows, Transloco, Ionic standalone and Ionicons.
2. Rewrite `ui-rules.md` for Ionic, Angular and SCSS, consistent with `ui-context.md`.
   - **For each of steps 1–2:** once the file is written, add it to the reading list in the root `CLAUDE.md` in the same change. The user approved this on 2026-12-23.
3. **Unit 06: Password reset and account security (API).**

## Blocked

- **Legal wording.** Risk warnings, the "not a party to any agreement" notice and the screening description (`legal.*` i18n keys) are waiting for review by a Cameroonian business lawyer (spec Section 13).
- **Source-of-funds tiers and the age check.** The FCFA thresholds and minimum age (20 or 21) are waiting for legal advice. Those features stay off until they are set.
- **Production hosting and email provider.** Waiting for the legal answer on storing personal data outside Cameroon. Local development is not blocked: it uses Docker, MinIO and Mailpit.

## Known Issues

| Issue | Severity | Status |
| --- | --- | --- |
| The spec mockups show gold primary buttons, but `ui-context.md` uses navy primary buttons (the agreed trusted-and-premium direction keeps gold for marks only). | Low | Open. User to confirm, or switch the primary button mapping. |
| `ai-workflow-rules.md` and `code-standards.md` refer to `build-plan.md`, which is still an unfilled template. The plan the agent should follow is `specs/00-build-plan.md`. | Medium | Open. Kept by the user's choice. Read `specs/00-build-plan.md` for build order. |
| Plus Jakarta Sans tabular figures (`tnum`). | Low | **Resolved 2026-12-23:** checked in the browser, digits are equal width with `tnum`. |
| In light mode the steel focus ring is **2.81:1** on the navy `inverse` panel (Welcome screen, later the admin sidebar), below the WCAG 3:1 minimum for focus indicators. Dark mode is 7.71:1, and on light surfaces 5.89:1. | Medium | Open. Needs a token decision from the user (for example a light ring, `inverse-foreground`, on `inverse` surfaces). Not changed without approval (`ui-context.md` invariant 10). |
| The web app's initial bundle is 504.8 kB raw (139 kB transferred), just over Angular's default 500 kB *warning* budget, so `nx build web` prints a warning. Unit 05 brought it down from 547.5 kB by importing Ionic components from their own entry points. | Low | Open. User to choose: raise the warning budget, or keep the warning as a reminder. |
| The browser tab icon is still the Nx default `favicon.ico`. | Low | Open. Replace with the bridge mark when brand assets are made (no unit covers it yet). |
| The common-password list (SecLists 10k) has only **51 entries of 10+ characters**, so with the 10-character minimum it blocks `qwertyuiop` or `1234567890` but not `password123` or `password1234`. | Medium | Open. User to choose: keep it, or switch to a list filtered to 10+ characters (e.g. from a larger SecLists file). |
| Port 3000 is also used by another local project (Jangora API). | Low | **Resolved 2026-12-23 (Unit 05):** this API now runs on 3001 (`.env.example`, the dev proxy and `auth.http`). |
| Docker group membership for the user's account applies only after logging out and back in. Until then, run Docker as `sg docker -c "docker compose up -d postgres"`. | Low | Open. Resolves itself at next login. |

---

## Open Questions

Do not decide these in code. Ask the user.

**Accounts and requests**
- What does a founder see on a request beyond "Verified investor": preferred deal type and typical amount? (Spec recommends both, never the name.)
- Do unanswered requests expire, and after how many days? (Spec recommends about 14.)
- Is there a cap on open requests per investor?
- Can an investor send a new request on a listing after being declined, or after `not_agreed`?
- Can a rejected founder apply again, or a rejected investor or identity verification resubmit, and after how long? (Until decided, `rejected` is final.)

**Listings and meetings**
- Can a founder edit a Live listing, and does an edit send it back to review?
- Do listings expire or need renewal after inactivity?
- Do staff attend meetings? Where do meetings take place (a VentureBridge location, or a public place agreed by phone)?

**Legal and operations**
- Source-of-funds thresholds in FCFA.
- Minimum age: 20 or 21.
- Data retention periods.
- Email provider and hosting region.

**Product and UI**
- Admin back-office language: French, English or both.
- At which onboarding step does the bottom tab bar first appear?
- Revenue model (decided after version 1 is live).

## Architecture Decisions

**Product (spec, confirmed 2026-12-14 and reconfirmed 2026-12-23)**
- **2026-12-14:** The product is named VentureBridge Global. It launches in Cameroon only, in French and English, with amounts in FCFA.
- **2026-12-14:** Deal types are loan and profit-sharing, as labels only. No equity.
- **2026-12-14:** Sign-in is email and password. Founders are screened with documents and an interview. Investors are verified with ID, selfie and source of funds. No guarantor check.
- **2026-12-23:** Every payment and agreement happens off the platform. No fees in version 1.
- **2026-12-23:** The VentureBridge team arranges the in-person meeting. Only the outcome is recorded (agreed, another meeting needed, not agreed). Nothing is tracked after that.
- **2026-12-23:** Spec changes are made in place in the v1 PDF. No v2 and no separate changes document.

**System design (decided by the user 2026-12-23)**
- **2026-12-23:** Nx monorepo: `apps/web` (Ionic + Angular), `apps/admin` (Angular), `apps/api` (NestJS), shared `libs/`.
- **2026-12-23:** Prisma ORM on PostgreSQL. Constraints Prisma cannot express are added as raw SQL in migrations.
- **2026-12-23:** Server-side sessions: an opaque token in an httpOnly cookie, with session rows in PostgreSQL. Later app-store builds send the same token as a Bearer header.
- **2026-12-23:** Look and feel is trusted and premium. Navy is primary, steel teal supports, and gold is used for the Screened and Verified marks only.
- **2026-12-23:** Light and dark mode in version 1, following the system setting, with a toggle.
- **2026-12-23:** Styling uses SCSS with `--vb-*` CSS variables mapped onto Ionic's theme variables. No Tailwind.
- **2026-12-23:** **One sign-in, both roles.** One `users` row per email; sign-up creates the chosen role's profile, and the other role is added later from Profile. Email is unique platform-wide.
- **2026-12-23:** Local PostgreSQL (and later Redis, MinIO, Mailpit) runs in Docker. PostgreSQL is on host port 5433.
- **2026-12-23:** Confirmation resend works by email address and always answers 204, with a 60-second cooldown per account. Only the newest confirmation link works. Emails are simple branded HTML plus plain text.
- **2026-12-23:** Playwright runs on the installed Google Chrome (no browser download). The local API port is 3001. The home placeholder shows a greeting and Sign out. Opening the confirmation link while signed out shows a "confirmed" screen with a Sign in button.
- **2026-12-23:** Sign-up and resend are limited to 10 requests per hour per IP each. No new-device alert on an account's first sign-in. Every signed-in route needs a confirmed email unless marked `@AllowUnverifiedEmail()`. Writes without an `Origin` header are allowed; a wrong `Origin` is refused.
- **2026-12-23:** Common passwords are checked against the SecLists `10k-most-common.txt` list, committed in `apps/api/src/auth/data/`.

**Agent defaults written into the context files (not yet reviewed by the user, so change on request)**
- Transloco for runtime French and English switching. Ionicons for icons. Fraunces and Plus Jakarta Sans self-hosted with Fontsource.
- Session lifetimes: 30 days for members, 12 h absolute and 30 min idle for staff. Sign-in limit: 5 failures per account per 15 min.
- Link lifetimes: staff and owner document view 5 min, upload 15 min, email confirmation 24 h, password reset 30 min.
- Upload limits: 2 MB for ID and selfie, 10 MB for documents, images compressed to 1600 px.
- Meeting reminder 24 h before the meeting, editable in settings.
- Staff accounts are a separate table linked to a verified identity. The super admin role does not include screening or meeting actions unless granted.
- `/api` has no version segment until app-store releases, then `/api/v2` for breaking changes.
- Testing uses Jest and Supertest for unit and integration tests, and Playwright at 360×740 for end-to-end tests. Conventional Commits.
- Investors can edit their preferences after approval. Coordinators can reschedule a meeting before the outcome is recorded.
- No AI in version 1.

## Assumptions

Record here anything the agent assumed because the user said to proceed without an answer. Format: `YYYY-MM-DD ASSUMPTION: <what> (instead of asking about <open question>)`.

- None yet.

---

## Session Notes

**2026-12-23 (Unit 05)**
- The user chose: Playwright on the installed Chrome, the API on port 3001, a Home placeholder with a greeting and Sign out, and a "confirmed" screen with Sign in after the link.
- Built Unit 05. Deviations are in the spec's *As built*: `vb-notice` stays in the web app until Unit 09, a translated Show/Hide password button, Ionic per-component imports, and gateway errors (502/503/504 without the API's body) counted as connection errors.
- Nx loads the root `.env` into every task, so its `PORT` reaches any process a task starts; `web-e2e` sets `PORT=4300` for its web server.
- `nx run web-e2e:e2e` builds and starts its own API and web app (about 30 s after the first build). Do not run it at the same time as `nx run api:e2e`.
- Still standing from the first session: the user removed the root `README.md`; do not recreate it unless asked.
- **Resume here:** Next Up 1–2, then Unit 06. Run `docker compose up -d` (or `sg docker -c "docker compose up -d"`) first.

**2026-12-23 (Unit 04)**
- The user chose: 10 requests per hour per IP on sign-up and resend, no new-device alert on the first sign-in, a confirmed email required on all signed-in routes except a short list, and requests without `Origin` allowed.
- Built Unit 04. The test-only `GET /api/test-probe` route exists only in e2e (`test/support/probe.controller.ts`).
- `.env` cannot be sourced by bash (`EMAIL_FROM` has unquoted `<…>`); the API loads it itself, so start the built API with `PORT=3001 node dist/apps/api/main.js` from the repo root.
- **Resume here:** Next Up 1–2, then Unit 05. Run `docker compose up -d` (or `sg docker -c "docker compose up -d"` until the next login) before `nx serve api` or `nx run api:e2e`.

**2026-12-23 (Unit 03)**
- The user chose: resend by email address (always 204), a 60 s cooldown, only the newest link working, and a simple branded email.
- Built Unit 03. `@nestjs/bullmq` stays on 11 (12 is ESM-only). BullMQ 6 needs `ioredis` installed alongside it.
- The user pushed Units 02 and 03 (`origin/main` = `3c7c67d`).
- **Resume here:** Next Up 1–2, then Unit 04. Run `docker compose up -d` (or `sg docker -c "docker compose up -d"` until the next login) before `nx serve api` or `nx run api:e2e`.

**2026-12-23 (Unit 02)**
- The user chose one sign-in for both roles, Docker for the database, and the SecLists 10k password list. They installed Docker (`docker.io`, `docker-compose-v2`).
- Built Unit 02. NestJS stayed on 11 (12 needs Node 24.9+ for Jest). Prisma pinned to 7.10.1 with the pg driver adapter.
- Found that the 10k list barely overlaps the 10-character minimum (Known Issues).
- **Resume here:** Next Up 1–2, then Unit 03. Run `docker compose up -d postgres` before `nx serve api` or `nx run api:e2e`.

**2026-12-23 (Unit 01)**
- Wrote `specs/01-workspace-and-welcome-screen.md` after the user answered: first-visit language (phone language if FR or EN, else French), the French tagline, unwired buttons until Unit 05, and git (they will provide a remote URL).
- Built Unit 01. Ionic 9 changed the import path (`@ionic/angular`, no `/standalone`); `ui-context.md` and `code-standards.md` were corrected. The welcome primary-button text token was corrected to `inverse` (it was `primary`, which vanishes in dark mode).
- Found that the steel focus ring is under 3:1 on navy in light mode (Known Issues). Not changed without approval.
- Docker is not installed on this machine; Unit 02 needs it.
- **Resume here:** Next Up 1–2 (`library-docs.md`, `ui-rules.md`), then Unit 02 once Docker is installed and the sign-in decision is made. The workspace is a git repository on `main`.
