# Unit 03: Email Confirmation (API)

## Goal

Sign-up now sends a confirmation email, in the member's language, through a BullMQ `email` queue on Redis and an `EmailProvider` that delivers to Mailpit. `POST /api/auth/verify-email` confirms the address with the link's token. `POST /api/auth/verify-email/resend` sends a fresh link. A used token returns `409`, an expired one `410`.

Boundary: **API**, plus the email copy keys it adds to `libs/shared/i18n` and the Redis and Mailpit Docker services. There is no web screen (Unit 05), no session, guard or throttler (Unit 04), and no `notifications` table or `send-notification` job (Unit 15).

## Decisions for this unit (user, 2026-12-23)

| Question | Answer |
| --- | --- |
| How resend works before sign-in exists | **By email address.** `POST /api/auth/verify-email/resend` takes `{ email }` and always answers `204`, whether the account exists, is already confirmed, or nothing was sent. It never reveals who has an account. |
| Resend limit before the throttler (Unit 04) | **60-second cooldown per account.** If a confirmation token was created for that account less than 60 s ago, resend does nothing (still `204`). Based on `email_tokens.created_at`, with no Redis counters. |
| Older links after a new email | **Only the newest link works.** Creating a confirmation token marks that account's earlier unused confirmation tokens as used, so an old link returns `409 auth.tokenUsed`. |
| Email look | **Simple branded.** Navy band with "VentureBridge Global" as text (no images), a greeting, one button, the link written out, the 24-hour validity, and a plain-text version. |

**Agent decisions (technical, within the existing rules):**

- **Greeting uses the full name as typed** (`Bonjour Ngono Marie Claire,`). Name order varies in Cameroon, so a "first name" cannot be picked out reliably.
- **The job creates the token.** Job payloads may carry IDs only (code-standards.md → Data and Storage), and only the token's sha256 is stored. So the `send-auth-email` job receives `{ userId, purpose }`, and the processor creates the token, stores its hash, and sends the email in the same run. A retry creates a new token, which supersedes the unsent one.
- **Signing up still succeeds if Redis is down.** The enqueue happens after the user is saved. If it fails, the error is logged (user ID only) and sign-up still returns `201`; the member can use resend.
- **Unknown tokens** return `404 auth.tokenInvalid`. A malformed token returns `400 validation.failed`.
- Redis and Mailpit ports are published on `127.0.0.1` only, so a password-less Redis is not reachable from the local network.

## Design

### Endpoints

**`POST /api/auth/verify-email`**

```json
{ "token": "3q2-7wJ0kZ…43 characters, base64url" }
```

| Case | Status | Body |
| --- | --- | --- |
| Valid, unused, not expired | **200** | `{ "data": MemberView }` with `emailVerified: true` |
| Token field missing, not a string, or not 43 base64url characters | 400 | `validation.failed`, `fields.token` = `required` or `invalid` |
| No token with that hash for purpose `verify_email` | 404 | `auth.tokenInvalid` |
| `used_at` is set (used, or superseded by a newer email) | 409 | `auth.tokenUsed` |
| `expires_at` ≤ now | 410 | `auth.tokenExpired` |

- Checks run in this order: unknown, then used, then expired.
- The update is one transaction:
  - The token is marked used with a conditional `updateMany({ where: { id, usedAt: null }, data: { usedAt: now } })`. If it updated 0 rows, the request lost a race and gets `409 auth.tokenUsed`.
  - `users.email_verified_at` is set to now, but only while it is still null.

**`POST /api/auth/verify-email/resend`**

```json
{ "email": "Marie@Example.com" }
```

- The email is trimmed and lower-cased, as in sign-up. A missing or malformed email returns `400 validation.failed`. Every well-formed request returns **204** with no body.
- An email is queued only when **all** of these hold:
  - a user has that email,
  - its `email_verified_at` is null,
  - and its newest `verify_email` token was created 60 s or more ago, or it has none.
- Otherwise nothing happens, and nothing in the response or its timing differs on purpose. (A difference in database work is accepted for version 1, and the throttler in Unit 04 limits probing.)

**Sign-up change:** after the user is created, `AuthService.signUp` calls `EmailVerificationService.queueVerificationEmail(userId)`. The response is unchanged.

### Confirmation link

`${WEB_APP_ORIGIN}/verify-email?token=<token>`, built with `URL` and `searchParams`.

- The web screen at that path (Unit 05) will post the token to the API.
- In this unit the link is opened by copying the token into `POST /api/auth/verify-email`.

### Token

| Item | Value |
| --- | --- |
| Raw token | `randomBytes(32).toString('base64url')`: 43 characters. Sent only in the email and never stored or logged. |
| Stored | `token_hash` = sha256 of the raw token, as lower-case hex (64 characters), unique |
| Lifetime | 24 hours (`VERIFY_EMAIL_TOKEN_TTL_HOURS = 24`), from `Clock.now()` |
| Use | Once |

### Email

Built by `renderVerifyEmail({ locale, fullName, link })`, which returns `{ subject, html, text }`.

**Layout (HTML):**

- `<html lang="fr|en">`, UTF-8, and a hidden preheader.
- Table-based, at most 560 px wide, all styles inline.
- A navy header band (`inverse`) with "VentureBridge Global" in `inverse-foreground`, in a serif stack: `Georgia, 'Times New Roman', serif`. Fraunces cannot load in email clients.
- A white card (`surface`) on the `background` colour, with a `border`, in a sans stack: `Arial, Helvetica, sans-serif`.
- Text in `text-primary`, with secondary lines in `text-muted`.
- The button is an `<a>`:
  - background `primary`, text `primary-foreground`
  - radius 10 px (`--vb-radius-md`), padding 14 × 24 px, bold
  - at least 44 px tall
- Below the button, the full link is written out as plain text.
- Colours are fixed hex values, because CSS variables don't work in email. They live in one constant, `EMAIL_COLOURS`, in `email-layout.ts`, named after their tokens. A test checks each value equals that token's **light-mode** value in `libs/ui/src/styles/_tokens.scss`.
- Every interpolated value is HTML-escaped (`& < > " '`). No dark-mode variant in this unit.

**Plain text:** the same lines in order, with the link on its own line.

**Copy** comes from `libs/shared/i18n` (architecture invariant 14). New keys, in both files:

| Key | English | French |
| --- | --- | --- |
| `email.common.signature` | The VentureBridge Global team | L’équipe VentureBridge Global |
| `email.common.automated` | This is an automatic message. Please do not reply. | Ceci est un message automatique. Merci de ne pas y répondre. |
| `email.verifyEmail.subject` | Confirm your email address | Confirmez votre adresse e-mail |
| `email.verifyEmail.preheader` | One step left to open your VentureBridge Global account. | Plus qu’une étape pour ouvrir votre compte VentureBridge Global. |
| `email.verifyEmail.greeting` | Hello {{name}}, | Bonjour {{name}}, |
| `email.verifyEmail.intro` | Thank you for creating your VentureBridge Global account. Please confirm that this email address is yours. | Merci d’avoir créé votre compte VentureBridge Global. Veuillez confirmer que cette adresse e-mail est bien la vôtre. |
| `email.verifyEmail.button` | Confirm my email | Confirmer mon e-mail |
| `email.verifyEmail.linkHelp` | If the button does not work, copy this link into your browser: | Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur : |
| `email.verifyEmail.expiry` | This link is valid for {{hours}} hours and works only once. | Ce lien est valable {{hours}} heures et ne fonctionne qu’une seule fois. |
| `email.verifyEmail.ignore` | If you did not create this account, you can ignore this email. | Si vous n’avez pas créé ce compte, vous pouvez ignorer cet e-mail. |

French uses the typographic apostrophe (’) and a no-break space before `:`.

### Data (Prisma)

New enum `email_token_purpose` with one value, `verify_email`. Unit 06 adds `reset_password`.

New table **`email_tokens`**:

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | `gen_random_uuid()` |
| user_id | uuid | FK → `users`, `ON DELETE RESTRICT` |
| purpose | `email_token_purpose` | |
| token_hash | text | Unique |
| expires_at | timestamptz | |
| used_at | timestamptz null | |
| created_at | timestamptz | default now |

- Index on `(user_id, purpose, created_at)` for the cooldown and supersede queries.
- No `updated_at`: rows change only once, when `used_at` is set.
- Migration name: `email_confirmation`.

## Implementation

### 1. Docker (`docker-compose.yml`)

Add two services next to `postgres`:

- **`redis`**:
  - image `redis:7.4-alpine`, container `vb-redis`
  - port `127.0.0.1:6379:6379`
  - no volume: Redis holds nothing that must survive
  - healthcheck `redis-cli ping` every 5 s
- **`mailpit`**:
  - image `axllent/mailpit`, pinned to the current release tag when installed, container `vb-mailpit`
  - ports `127.0.0.1:1025:1025` (SMTP) and `127.0.0.1:8025:8025` (web UI and API)
  - no volume

### 2. Configuration

New variables, added to `EnvironmentVariables`, `AppConfig` getters, `.env.example` and the code-standards table:

| Variable | Rule | `.env.example` |
| --- | --- | --- |
| `REDIS_URL` | starts with `redis://` | `redis://localhost:6379/0` |
| `WEB_APP_ORIGIN` | `^https?://[^/]+$` (scheme and host, no path or trailing slash) | `http://localhost:4200` |
| `EMAIL_TRANSPORT` | `smtp` (the only transport until a provider is chosen) | `smtp` |
| `EMAIL_FROM` | non-empty string | `VentureBridge Global <no-reply@example.com>` |
| `SMTP_HOST` | non-empty string | `localhost` |
| `SMTP_PORT` | integer 1–65535 | `1025` |

`AppConfig.redisConnection` parses `REDIS_URL` into `{ host, port, db, username?, password? }` for BullMQ, so `ioredis` is not imported directly.

### 3. Clock (`src/common/clock.ts`)

- `abstract class Clock { abstract now(): Date }` and `SystemClock`.
- Provided globally by `ClockModule` as `{ provide: Clock, useClass: SystemClock }`.
- New code in this unit reads time only through it (code-standards.md → NestJS Patterns).

### 4. Email sending (`src/notifications/`)

- `email/email-provider.ts`:
  - The `EmailProvider` interface, exactly as in architecture.md: `send({ to, subject, html, text }) → { providerMessageId }`.
  - The DI token `EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER')`.
- `email/smtp-email-provider.ts`:
  - `SmtpEmailProvider` uses a `nodemailer` transport with `{ host, port, secure: false }` and no auth, built once in the constructor.
  - Sends `from: config.emailFrom`.
  - `providerMessageId` comes from `info.messageId`.
- `email/email-copy.ts`:
  - `emailText(locale, key, params?)` reads the bundled `fr.json` / `en.json` from `@vb/shared-i18n`, synchronously, as JSON imports.
  - It fills in `{{param}}` and throws if a key or param is missing.
  - `escapeHtml()` lives here too.
- `email/email-layout.ts`:
  - `EMAIL_COLOURS`.
  - `renderLayout({ locale, preheader, blocks })` returns `{ html, text }`. The blocks are `paragraph`, `muted`, `button` and `link`.
- `email/templates/verify-email.template.ts`: `renderVerifyEmail(...)`.
- `notifications.module.ts`:
  - Provides `EMAIL_PROVIDER`: `SmtpEmailProvider` when `EMAIL_TRANSPORT=smtp`.
  - Exports it.

### 5. Queue (`src/jobs/`)

- `queues.ts`:
  - `EMAIL_QUEUE = 'email'` and `SEND_AUTH_EMAIL_JOB = 'send-auth-email'`.
  - `interface SendAuthEmailJob { userId: string; purpose: EmailTokenPurpose }`.
  - `EMAIL_JOB_OPTIONS`: `attempts: 5`, `backoff: { type: 'exponential', delay: 30_000 }`, `removeOnComplete: true`, `removeOnFail: true`.
- `jobs.module.ts`:
  - `BullModule.forRootAsync`, with the connection from `AppConfig.redisConnection` and `prefix: 'vb'`.
  - Imports `AuthModule` and provides `EmailProcessor`.
- `email.processor.ts`:
  - `@Processor(EMAIL_QUEUE) class EmailProcessor extends WorkerHost`.
  - For `send-auth-email` with purpose `verify_email`, it calls `emailVerification.sendVerificationEmail(userId)`.
  - An unknown job name throws. The processor has no other logic, because jobs call feature services.
  - `@OnWorkerEvent('failed')`: when `attemptsMade >= attempts`, it logs `[EmailProcessor.onFailed] send-auth-email gave up` with `{ jobId, userId, purpose }` only.
- The queue is registered in `AuthModule` with `BullModule.registerQueue({ name: EMAIL_QUEUE, defaultJobOptions: EMAIL_JOB_OPTIONS })`, so the service can inject it.
- `AppModule` imports `ClockModule`, `NotificationsModule` and `JobsModule`.

### 6. Email verification (`src/auth/`)

- `email-tokens.ts`: `createRawToken()`, `hashToken(raw)` (sha256 hex), `RAW_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/`, and `VERIFY_EMAIL_TOKEN_TTL_HOURS = 24`.
- `email-verification.service.ts`, the `EmailVerificationService`:
  - **`queueVerificationEmail(userId)`:**
    - Adds `SEND_AUTH_EMAIL_JOB` with `{ userId, purpose: 'verify_email' }` and `jobId: \`verify_email-${userId}\``. While a job is waiting, a duplicate is ignored. (BullMQ refuses `:` in custom IDs.)
  - **`resend(email)`:** applies the three conditions in *Design*, then calls `queueVerificationEmail`. Returns nothing.
  - **`sendVerificationEmail(userId)`**, called by the job:
    1. Loads `{ id, email, fullName, locale, emailVerifiedAt }`. If the user is missing or already confirmed, it logs at debug and returns. No retry.
    2. In one transaction:
       - Marks this user's unused `verify_email` tokens as used (`used_at = now`).
       - Creates the new token row (`expires_at = now + 24 h`).
       - If the user disappeared in between, Prisma error `P2003`/`P2025` is caught and the job returns without retrying.
    3. Renders and sends through `EMAIL_PROVIDER`.
    4. Logs `[EmailVerificationService.sendVerificationEmail] sent` with `{ userId }`.
    5. A send error propagates, so BullMQ retries.
  - **`verify(rawToken)`:** applies the checks and the transaction in *Design*, and returns `toMemberView(user)` (Unit 02 mapper and select).
- `dto/verify-email.dto.ts`: `token`, `@IsDefined @IsString @Matches(RAW_TOKEN_PATTERN)`.
- `dto/resend-verification.dto.ts`: `email`, with the same transform and validators as in `SignUpDto`.
  - Move the email transform and decorators into a shared `dto/email-field.ts` (`@EmailField()`), and use it in both DTOs.
- `AuthController`:
  - `@Post('verify-email') @HttpCode(200)` returns `{ data }`.
  - `@Post('verify-email/resend') @HttpCode(204)` returns nothing.
- `AuthService.signUp`:
  - After the create, it calls `queueVerificationEmail`.
  - If that fails, it logs `[AuthService.signUp] could not queue verification email` with `{ userId }` and the error, and the sign-up response is unchanged.
- Shared types (`libs/shared/types`):
  - `VerifyEmailRequest { token: string }` and `ResendVerificationRequest { email: string }`.
  - `EMAIL_TOKEN_PURPOSES = ['verify_email'] as const` and `EmailTokenPurpose`.

### 7. Hand-run requests (`apps/api/http/auth.http`)

Add verify-email (with a placeholder token copied from Mailpit) and resend requests.

### 8. Tests

**Unit (Jest), `nx test api`:**

- `hashToken`: matches a known sha256 vector.
- `createRawToken`: matches `RAW_TOKEN_PATTERN`, and 100 calls give 100 different values.
- `emailText`:
  - fills in params
  - throws on a missing key or param
  - `escapeHtml` escapes all five characters
- `renderVerifyEmail`, for both locales:
  - The subject comes from the right language.
  - The HTML contains the link exactly once as `href` and once as text, and `lang="fr"` / `lang="en"`.
  - The text version contains the link.
  - A name `<b>Test</b> & Co` appears escaped in the HTML and as typed in the text.
- `EMAIL_COLOURS`: every value equals its light-mode token in `_tokens.scss`.
- `EmailVerificationService`, with a fake queue, a fake provider, a fixed `Clock` and a Prisma test double or the e2e database:
  - Sign-up enqueues a payload with exactly the keys `purpose` and `userId`.
  - `resend` does nothing for an unknown email, a confirmed user, or a token created 59 s ago, and enqueues at 60 s.
- `validateEnv`: rejects `WEB_APP_ORIGIN=http://localhost:4200/` and `EMAIL_TRANSPORT=sendgrid`.

**E2E (Supertest, real PostgreSQL, Redis and Mailpit), `nx run api:e2e`:**

- **Setup:**
  - The test environment uses `REDIS_URL=redis://localhost:6379/1` (or `TEST_REDIS_URL`) and the dev Mailpit.
  - `MAILPIT_API_URL` defaults to `http://localhost:8025`.
  - The email queue is obliterated in `beforeAll`.
  - `email_tokens` is truncated with the other tables.
- **Test emails** use the domain `e2e.example.com`. `test/support/mailpit.ts` provides:
  - `waitForEmail(to, { after })`: polls `GET /api/v1/search?query=to:"…"` for up to 10 s and returns the message with its HTML and text.
  - `deleteTestEmails()`: `DELETE /api/v1/search?query=to:e2e.example.com`, run in `afterAll`. Your own development emails in Mailpit are never touched.
- **`waitForQueueIdle()`** polls the queue until it has no waiting, active, delayed or prioritised jobs.
- **Cases:**
  1. A founder signs up in French: one email arrives with the French subject, the greeting with their full name and a link to `http://localhost:4200/verify-email?token=…`. `email_tokens` has one row whose `token_hash` is the sha256 of the link's token and is not the token itself.
  2. An investor signs up in English: the English subject.
  3. Posting the link's token returns `200` with `emailVerified: true`, and `email_verified_at` is set.
  4. Posting the same token again returns `409 auth.tokenUsed`.
  5. A token whose `expires_at` was moved into the past returns `410 auth.tokenExpired`, and the user stays unconfirmed.
  6. A well-formed unknown token returns `404 auth.tokenInvalid`. `"abc"` returns `400` with `fields.token = ['invalid']`.
  7. Resend for an unknown email returns `204`, and no job or token is added after the queue is idle.
  8. Resend right after sign-up returns `204`, but there is still only one token (cooldown).
  9. Resend after the latest token's `created_at` was moved back 61 s returns `204`, and a second email arrives. The first link now returns `409 auth.tokenUsed`, and the second returns `200`.
  10. Resend for a confirmed member returns `204`, and no token is added.
  11. A malformed resend email returns `400` with `fields.email = ['invalid']`.
  12. All Unit 02 cases still pass, now with the domain `e2e.example.com`.

## Dependencies

- `bullmq` (6.x): queue and worker on Redis
- `@nestjs/bullmq` (**11.x**): NestJS integration. 12.x is ESM-only, like NestJS 12, so it does not fit this NestJS 11 / Jest setup.
- `nodemailer` (and `@types/nodemailer` if it ships no types): SMTP transport to Mailpit
- Docker: `redis:7.4-alpine`, `axllent/mailpit`

**Not in this unit:** sessions, cookies, guards, `@nestjs/throttler`, `helmet`, `@nestjs/schedule`, the `maintenance` queue, `notifications`, the clean-up job for expired tokens (Unit 33), password reset (Unit 06), and any web screen.

## Verify when done

- [ ] `docker compose up -d` runs healthy `vb-postgres`, `vb-redis` and `vb-mailpit`. Mailpit's inbox opens at http://localhost:8025.
- [ ] Migration `email_confirmation` applied. `email_tokens` and its index match the Data section.
- [ ] `npx nx run-many -t lint stylelint test build` passes with no new warnings.
- [ ] `npx nx run api:e2e` passes, covering every case above.
- [ ] `npx prettier --check .` passes.
- [ ] With `nx serve api` running, by hand:
  - [ ] Sign up with `locale: "fr"`, and the French email is in Mailpit.
  - [ ] Its token, posted to `verify-email`, returns `200`; posted again, it returns `409`.
  - [ ] A resend within 60 s sends nothing.
- [ ] The API log has no email address, name, token or link: only user IDs and job IDs.
- [ ] The Redis job data holds only `userId` and `purpose`, checked with `redis-cli` on a waiting job or with the unit test.
- [ ] `.env.example` lists the six new variables, and `code-standards.md` lists the new packages.
- [ ] Context files updated: tracker, code standards, architecture (local development ports, job payload note). One commit, `feat(api): email confirmation (unit 03)`, pushed.

## As built (2026-12-23)

| Spec said | Built | Why |
| --- | --- | --- |
| Dependencies `bullmq`, `@nestjs/bullmq`, `nodemailer` | Also **`ioredis` 5.x** | BullMQ 6 made `ioredis` an optional peer and refuses to start without it. Added to `code-standards.md`. |
| `@types/nodemailer` if needed | Not installed | nodemailer 11 ships its own types. |
| `axllent/mailpit` pinned at install | `axllent/mailpit:v1.35.1` | The current release on 2026-12-23. |
| `emailText` reads the JSON from `@vb/shared-i18n` | `@vb/shared-i18n` now also exports `en` and `fr` (`src/lib/bundled.ts`) | The web build drops these unused exports: its initial bundle is still 547.55 kB. |
| Sign-up logs and continues if queueing fails | Also gives up after **3 s** | BullMQ waits for Redis to come back instead of failing, which would otherwise hang sign-up. |
| `verify` looks up the token by hash | `findFirst({ tokenHash, purpose: 'verify_email' })` | With one purpose, a separate purpose check is always true and fails lint. The query stays correct when Unit 06 adds `reset_password`. |
| Processor `switch` on purpose | A `Record<EmailTokenPurpose, handler>` | Same lint reason; a missing purpose becomes a compile error. |
| Plain text: button label then link | Label on one line, link on the next, **no colon** | French needs a no-break space before `:`. A test checks there is no `:` before a line break. |
| Plain text repeats the link help | The "if the button does not work" line and the second link are HTML-only | The plain-text version already shows the link under the button. |
| E2E helpers | `test/support/test-app.ts` (`createTestApp`, `resetDatabase`, `waitForQueueIdle`) and `test/support/mailpit.ts` | Shared by both e2e files. |
| Test email domain | `e2e.example.com`, with a per-run suffix on each address | So tests only delete their own Mailpit messages. |

**Results**

- `docker compose up -d`: `vb-postgres`, `vb-redis` and `vb-mailpit` are healthy.
- Migration `20261223170536_email_confirmation` applied.
- `nx run-many -t lint stylelint test build`: passes for 6 projects (87 unit tests; the only warning is the existing web bundle budget).
- `nx run api:e2e`: 22 of 22 pass, three runs in a row. No test emails are left in Mailpit afterwards.
- `prettier --check .`: passes.
- By hand, against `nx serve api` on port 3001 (port 3000 was taken by another local project):
  - French sign-up returned `201`, and the French email arrived in Mailpit. Its HTML was checked in the browser.
  - Verify returned `200`; repeating it returned `409 auth.tokenUsed`.
  - A resend within 60 s sent nothing (one email in total).
  - A resend for an unknown address returned `204`.
  - The log has only user IDs: no email, name, token or link.
