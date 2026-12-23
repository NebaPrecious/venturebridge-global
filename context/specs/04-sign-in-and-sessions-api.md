# Unit 04: Sign-in and Sessions (API)

## Goal

Members sign in with email and password and get a server-side session in the `__Host-vb_session` cookie. Every route needs a session unless marked `@Public()`, and every signed-in route needs a confirmed email unless marked `@AllowUnverifiedEmail()`. `GET /api/me` returns the member and their access levels.

The unit also adds:

- sign-out and sign-out-everywhere
- the `Origin` check on writes
- failed sign-in limits (5 per account, 20 per IP, per 15 min) and request limits on sign-up and resend
- `helmet`
- the `vb_device` cookie, with a new-device alert email

Boundary: **API**, plus the shared types, the email copy keys and the date formatter it introduces. There is no web screen (Unit 05), staff sign-in (Unit 08), password reset or `PATCH /api/me` (Unit 06), Bearer tokens (app-store builds, later), or session clean-up job (Unit 33).

## Decisions for this unit (user, 2026-12-23)

| Question | Answer |
| --- | --- |
| Limits on sign-up and resend | **10 requests per hour per IP address, for each route.** The 11th returns `429 request.rateLimited` with a `Retry-After` header. |
| New-device alert on the first sign-in | **Skipped.** No alert when the account has never had a session. From then on, a sign-in from a device the account has never used sends one. |
| Which signed-in routes need a confirmed email | **All of them, except a short list.** An unconfirmed member gets `403 auth.emailNotVerified` everywhere except routes marked `@AllowUnverifiedEmail()`: `GET /api/me`, `POST /api/auth/sign-out` and `/sign-out-everywhere`. Public routes are not affected. This replaces the opt-in `@RequireEmailVerified()` in `code-standards.md`. |
| Requests without an `Origin` header | **Allowed.** Only a POST/PUT/PATCH/DELETE whose `Origin` is present and not `WEB_APP_ORIGIN` is refused (`403 request.originNotAllowed`). curl and the later app-store build keep working, and browsers always send `Origin` on such requests. |

**Agent decisions (within the existing rules):**

- **Signing in with an unconfirmed email is allowed.** The member gets a session, but only the routes above work (architecture.md → Access levels).
- **A disabled account** (`users.disabled_at` set) gets `403 auth.accountDisabled`, only after the correct password, so the message never reveals anything to someone guessing. An existing session of a disabled member returns `401`.
- **Wrong password and unknown email answer the same:** `401 auth.invalidCredentials`. For an unknown email the password is checked against a fixed dummy argon2id hash, so the time taken is similar.
- **Cookies are always `Secure`.** Browsers treat `http://localhost` as secure, so local development works without HTTPS.
- **The new-device email** says when the sign-in happened, in Cameroon time. It does not include the IP address or browser, which are hard to present reliably without a user-agent parsing library.
- A successful sign-in clears that account's failure count. The per-IP count is left alone.

## Design

### Endpoints

| Method | Path | Access | Body | Success |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/sign-in` | `@Public()` | `{ email, password }` | **200** `{ data: MeView }`, sets the session and device cookies |
| POST | `/api/auth/sign-out` | session, `@AllowUnverifiedEmail()` | none | **204**, revokes this session and clears the session cookie |
| POST | `/api/auth/sign-out-everywhere` | session, `@AllowUnverifiedEmail()` | none | **204**, revokes all of this member's sessions and clears the cookie |
| GET | `/api/me` | session, `@AllowUnverifiedEmail()` | none | **200** `{ data: MeView }` |
| POST | `/api/auth/sign-up` | `@Public()`, 10/h per IP | unchanged | unchanged |
| POST | `/api/auth/verify-email` | `@Public()` | unchanged | unchanged |
| POST | `/api/auth/verify-email/resend` | `@Public()`, 10/h per IP | unchanged | unchanged |

**Sign-in request:** `email` uses the same `@EmailField()` as sign-up. `password` is a required string of at most 128 characters. There is no minimum or common-password check here, so old passwords keep working if the rules change.

**Sign-in errors, in the order they are checked:**

| Case | Status | `code` |
| --- | --- | --- |
| Missing or malformed fields | 400 | `validation.failed` |
| `Origin` present and not allowed | 403 | `request.originNotAllowed` |
| 20 or more failed sign-ins from this IP in the current 15-minute window | 429 | `auth.tooManyAttempts` |
| 5 or more failed sign-ins for this email in the current 15-minute window | 429 | `auth.tooManyAttempts` |
| Unknown email, or wrong password (each counts as a failure for the IP and the email) | 401 | `auth.invalidCredentials` |
| Correct password, account disabled | 403 | `auth.accountDisabled` |

So the 6th attempt after 5 wrong passwords returns `429`, even with the right password, until the window ends.

**Errors on session routes:**

| Case | Status | `code` |
| --- | --- | --- |
| No cookie, unknown token, revoked, expired, or member disabled | 401 | `auth.unauthenticated` |
| Signed in, email not confirmed, route not marked `@AllowUnverifiedEmail()` | 403 | `auth.emailNotVerified` |

### `MeView` (`libs/shared/types`)

```ts
export const ACCESS_LEVELS = ['signed_in', 'email_verified', 'founder', 'verified_investor'] as const;
export type AccessLevel = (typeof ACCESS_LEVELS)[number];
export interface MeView extends MemberView { access: AccessLevel[] }
```

- `access` always contains `signed_in`.
- It adds `email_verified` when `emailVerified` is true, and `founder` when the member has a founder profile.
- `verified_investor` is never present until investor verification exists (Unit 19).
- Built field by field by `toMeView()`, with an exact-key test.

### Sessions

| Item | Value |
| --- | --- |
| Token | `randomBytes(32)` as base64url (43 characters), in the cookie only. The table stores its sha256 hex. |
| Lifetime | 30 days, sliding. On an authenticated request, if `last_seen_at` is 1 hour old or more, `last_seen_at = now`, `expires_at = now + 30 days`, and the cookie is set again with a fresh `Max-Age`. Otherwise there is no write. |
| Cookie `__Host-vb_session` | `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`, with no `Domain`. |
| Sign-out | Clears the cookie (same name, path and flags, `Max-Age=0`). |
| Cookie `vb_device` | 32 random bytes as base64url, `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=34560000` (400 days, the browser maximum). It is set on sign-in when missing or malformed and is never cleared by sign-out. The session stores its sha256 as `device_id_hash`. |
| New device | At sign-in, the alert is queued when the member **has at least one earlier session** and **none of them has this `device_id_hash`**. |

### Data (Prisma)

- New enum `session_subject_type` with one value, `user`. Unit 08 adds `staff`.
- New table **`sessions`**:

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | `gen_random_uuid()` |
| token_hash | text | Unique |
| subject_type | `session_subject_type` | |
| subject_id | uuid | The `users.id` (or later `staff_members.id`). No foreign key, because it points at two tables. |
| device_id_hash | text | sha256 of `vb_device` |
| ip | text null | `req.ip`, at sign-in |
| user_agent | text null | At most 512 characters |
| last_seen_at | timestamptz | |
| expires_at | timestamptz | |
| revoked_at | timestamptz null | |
| created_at | timestamptz | default now |

- Indexes: `(subject_type, subject_id)` and `(subject_type, subject_id, device_id_hash)`.
- Migration name: `sessions`.

### New-device email

Sent through the existing `email` queue. The job payload becomes a union with IDs only:

```ts
type SendAuthEmailJob =
  | { kind: 'verify_email'; userId: string }
  | { kind: 'new_device'; userId: string; sessionId: string };
```

- This replaces Unit 03's `{ userId, purpose }`.
- The job ID is `verify_email-<userId>` or `new_device-<sessionId>`.

Copy keys, in both files, with the same branded layout and no button:

| Key | English | French |
| --- | --- | --- |
| `email.newDevice.subject` | New sign-in to your account | Nouvelle connexion à votre compte |
| `email.newDevice.preheader` | Your account was signed in to from a new device. | Votre compte a été utilisé depuis un nouvel appareil. |
| `email.newDevice.greeting` | Hello {{name}}, | Bonjour {{name}}, |
| `email.newDevice.intro` | Your VentureBridge Global account was signed in to from a new device or browser on {{when}} (Cameroon time). | Une connexion à votre compte VentureBridge Global a eu lieu depuis un nouvel appareil ou navigateur le {{when}} (heure du Cameroun). |
| `email.newDevice.ifYou` | If this was you, there is nothing to do. | Si c’était vous, vous n’avez rien à faire. |
| `email.newDevice.ifNotYou` | If it was not you, change your password and sign out of all devices from your Profile. | Si ce n’était pas vous, changez votre mot de passe et déconnectez tous les appareils depuis votre Profil. |

`{{when}}` comes from a new helper in `libs/shared/util`, `formatDateTime(date, locale)`:

- It uses `Intl.DateTimeFormat`, with `dateStyle: 'long'`, `timeStyle: 'short'` and `timeZone: 'Africa/Douala'`.
- `fr` uses `fr-CM`, giving for example `23 décembre 2026 à 18:20`; `en` uses `en-GB`, giving `23 December 2026 at 18:20`.
- The web app reuses it later.

## Implementation

### 1. Packages and app setup

- Install `cookie-parser` and `@types/cookie-parser`, `helmet`, `@nestjs/throttler` (6.x) and `@nest-lab/throttler-storage-redis`.
- `configureApp()`:
  - Adds `app.use(helmet())` and `app.use(cookieParser())` before the prefix and pipes.
  - Nothing else changes. `trust proxy` stays off until hosting (Unit 37), so `req.ip` is the socket address.

### 2. Rate-limit Redis (`src/common/redis/`)

- `RATE_LIMIT_REDIS` is an `ioredis` client built from `AppConfig.redisConnection` with `keyPrefix: 'vb:rl:'`, and closed on shutdown.
- It is provided by a global `RedisModule`.
- This folder is the only place `ioredis` is imported, apart from the e2e helpers. Update `code-standards.md` to say so.

### 3. Guards and decorators (`src/common/auth/`)

- `public.decorator.ts` provides `@Public()`. `allow-unverified-email.decorator.ts` provides `@AllowUnverifiedEmail()`. `current-actor.decorator.ts` provides `@CurrentActor()`, which returns `SessionActor { userId, sessionId, emailVerified }`.
  - The actor is attached to the request through a typed Express `Request` augmentation (`vbActor?: SessionActor`).
- `origin.guard.ts` (`OriginGuard`):
  - For `POST`, `PUT`, `PATCH` and `DELETE`, if an `Origin` header is present and not equal to `WEB_APP_ORIGIN`, it throws `ForbiddenException('request.originNotAllowed')`.
  - The check itself is the pure function `isAllowedOrigin(method, origin, allowed)`.
- `session.guard.ts` (`SessionGuard`):
  - `@Public()` routes pass.
  - Otherwise it reads `__Host-vb_session`, and `SessionService.authenticate(rawToken)` returns the actor or null. Null throws `UnauthorizedException('auth.unauthenticated')`.
  - When the session was refreshed, the guard sets the cookie again on the response.
- `email-verified.guard.ts` (`EmailVerifiedGuard`):
  - `@Public()` and `@AllowUnverifiedEmail()` routes pass.
  - Otherwise `actor.emailVerified` must be true, or it throws `ForbiddenException('auth.emailNotVerified')`.
- All three are registered as `APP_GUARD` in `AuthModule`, in the order Origin → Session → EmailVerified.
- Mark the existing routes `@Public()`: sign-up, verify-email and resend.

### 4. Sessions (`src/auth/`)

- `tokens.ts`: move `createRawToken`, `hashToken` and `RAW_TOKEN_PATTERN` here from `email-tokens.ts`, which keeps only the email constants. Sessions and email tokens share them.
- `session-cookies.ts`:
  - The names `SESSION_COOKIE = '__Host-vb_session'` and `DEVICE_COOKIE = 'vb_device'`.
  - `sessionCookieOptions()`, `deviceCookieOptions()`, `setSessionCookie(res, token)`, `clearSessionCookie(res)` and `readOrIssueDeviceId(req, res)`.
- `session.service.ts` (`SessionService`, uses `Clock`):
  - **`create(userId, { deviceId, ip, userAgent })`** returns `{ rawToken, sessionId, isNewDevice }`.
    - In one transaction, it checks for earlier sessions (any session, and any with the same `device_id_hash`) and inserts the new one.
    - `isNewDevice` is true only when earlier sessions exist and none matches the device.
  - **`authenticate(rawToken)`** returns `{ actor, refreshedToken? }` or null.
    - It finds by `token_hash` where `subject_type = 'user'`, `revoked_at` is null and `expires_at > now`, and joins the user's `emailVerifiedAt` and `disabledAt`. A disabled user gives null.
    - It applies the sliding refresh described in *Design*. `refreshedToken` is the same raw token, so the guard can set the cookie again.
  - **`revoke(sessionId)`** and **`revokeAllForUser(userId)`** use `updateMany`, with `revoked_at = now`, only where it is null.

### 5. Sign-in limits (`src/auth/sign-in-attempts.service.ts`)

- It uses `RATE_LIMIT_REDIS`. Keys:
  - `signin-fail:acct:<sha256(email)>`, so no email address is stored in Redis
  - `signin-fail:ip:<ip>`
- **`assertAllowed(email, ip)`**: if the IP count is 20 or more, or the account count is 5 or more, it throws `HttpException('auth.tooManyAttempts', 429)`.
- **`recordFailure(email, ip)`**: `INCR` both keys and `EXPIRE … 900 NX`, so each window is fixed at 15 minutes from its first failure.
- **`clearAccount(email)`**: deletes the account key.

### 6. Request limits on sign-up and resend

- `ThrottlerModule.forRootAsync`:
  - One throttler, `default`: `ttl` 3,600,000 ms, `limit` 10.
  - `storage: new ThrottlerStorageRedisService(rateLimitRedis)`.
- It is **not** a global guard. `@UseGuards(ThrottlerGuard)` is added only to `signUp` and `resendVerification`. Each route has its own counter.
- `ApiExceptionFilter` maps a 429 without a dotted code to `request.rateLimited` (the default-code table gains 429). The throttler's `Retry-After` header is kept.

### 7. Sign-in, sign-out and `/me`

- **`AuthService.signIn(input, context: { ip, userAgent, deviceId })`:**
  1. `attempts.assertAllowed(email, ip)`.
  2. Finds the user by email.
  3. Verifies the password with `argon2.verify`. If there is no user, it verifies against `DUMMY_PASSWORD_HASH`, created once at startup, and treats the result as a failure.
  4. On a failure: `recordFailure`, then `401 auth.invalidCredentials`.
  5. If the account is disabled: `403 auth.accountDisabled`.
  6. `attempts.clearAccount(email)`.
  7. `sessions.create(...)`.
  8. If `isNewDevice`, queues the `new_device` email, with the same 3-second limit and log-and-continue as in sign-up.
  9. Logs `[AuthService.signIn] signed in` with `{ userId, sessionId }`.
  10. Returns `{ rawToken, me: toMeView(user) }`.
- **`AuthController`:**
  - `signIn` takes `@Req()` and `@Res({ passthrough: true })` to read the IP, user agent and device cookie, set the cookies, and return `{ data: me }`.
  - `signOut` and `signOutEverywhere` call `SessionService` and clear the cookie.
  - The controller stays thin: all cookie work is in `session-cookies.ts`.
- **`MeController`** (`src/auth/me.controller.ts`): `GET /me` → `MeService.getMe(actor)` → `toMeView`.
- **`NewDeviceAlertService.send(userId, sessionId)`**, called by the email job:
  - Loads the member and the session's `created_at`. If either is missing, it skips.
  - Renders `renderNewDeviceEmail` and sends it.
- `EmailProcessor`'s handlers are keyed by `kind`.

### 8. Shared pieces

- `libs/shared/types`: `SignInRequest`, `ACCESS_LEVELS`, `AccessLevel` and `MeView`.
- `libs/shared/util`: `formatDateTime`, with tests for both locales and the Douala time zone (UTC+1, no daylight saving).
- `libs/shared/i18n`: the `email.newDevice.*` keys.

### 9. Hand-run requests (`apps/api/http/auth.http`)

Add sign-in, `GET /me`, sign-out and sign-out-everywhere. The REST Client extension keeps cookies.

### 10. Tests

**Unit:**

- `toMeView`: exact keys, and `access` for an unconfirmed member, a confirmed founder, and a confirmed investor.
- `isAllowedOrigin`:
  - A GET is allowed with any origin.
  - A POST is allowed without an origin and with the web origin.
  - A POST from another origin is refused, and so is the web origin plus a trailing path.
- Cookie options: both cookies, exactly as in *Design*.
- `formatDateTime`: `2026-12-23T17:20:00Z` gives `23 décembre 2026 à 18:20` and `23 December 2026 at 18:20`.
- `renderNewDeviceEmail`: both locales, the subject, `{{when}}` filled in, and the name escaped.
- The sliding refresh rule: 59 min, no refresh; 60 min, refresh.
- The job payload keys: `kind` and `userId` (plus `sessionId` for `new_device`).

**E2E** (real PostgreSQL, Redis, Mailpit). A new `test/auth-session.e2e-spec.ts`:

- **Setup:** `resetDatabase` also truncates `sessions`, and a new `resetRateLimits()` deletes the `vb:rl:*` keys in the test Redis before each test.
- **Test-only route:** a probe controller, `GET /api/test-probe`, protected by default, is added to the testing module only, to check the email gate.
- **Cases:**
  1. An unconfirmed member signs in and gets `200` with `access: ['signed_in', 'founder']`.
     - The `__Host-vb_session` and `vb_device` cookies have exactly the flags above.
     - The stored `token_hash` is the sha256 of the cookie value.
  2. `GET /api/me` with the cookie returns `200`. With no cookie, or a made-up token, it returns `401 auth.unauthenticated`.
  3. The unconfirmed member gets `403 auth.emailNotVerified` on the probe route. After confirming, the probe returns `200` with the same session.
  4. Five wrong passwords each return `401 auth.invalidCredentials`. The 6th attempt, with the correct password, returns `429 auth.tooManyAttempts`.
  5. An unknown email gets the same `401` body as a wrong password.
  6. 20 failures from one IP, across different emails, make the 21st attempt return `429`.
  7. 4 failures, then a success, then 1 more failure returns `401`, not `429`.
  8. Sign-out returns `204` and the cookie is cleared. The old cookie on `/me` then returns `401`.
  9. Sign-out-everywhere from one of two sessions makes both return `401`.
  10. Sliding refresh:
      - `last_seen_at` moved back 2 h: `/me` extends `expires_at` and sets the cookie again.
      - A second call straight away sets no cookie.
  11. An expired or revoked session returns `401`.
  12. `Origin`:
      - Sign-in with `Origin: http://evil.example` returns `403 request.originNotAllowed`.
      - With `http://localhost:4200`, or no `Origin`, it returns `200`.
  13. New device:
      - The first sign-in sends no alert.
      - A second sign-in without the device cookie sends `Nouvelle connexion à votre compte` (French member).
      - A third sign-in with that second device cookie sends nothing new.
  14. A disabled member with the correct password gets `403 auth.accountDisabled`, and their existing session returns `401`.
  15. The 11th sign-up from one IP within the hour returns `429 request.rateLimited` with `Retry-After`. The same applies to resend.
  16. `helmet` is active: the response has `X-Content-Type-Options: nosniff`.
- The Unit 02 and 03 e2e files keep passing, with `resetRateLimits()` in their `beforeEach`.

## Dependencies

- `cookie-parser`, `@types/cookie-parser`: read cookies
- `helmet`: security headers
- `@nestjs/throttler` (6.x): request limits on sign-up and resend
- `@nest-lab/throttler-storage-redis`: throttler counts in Redis

**Not in this unit:**

- staff sessions, `ADMIN_APP_ORIGIN` and Bearer tokens
- password reset and `PATCH /api/me`
- `RequireFounder` / `RequireVerifiedInvestor`
- the session clean-up job
- any web screen

## Verify when done

- [ ] Migration `sessions` applied, and the table and indexes match the Data section.
- [ ] `npx nx run-many -t lint stylelint test build` passes with no new warnings.
- [ ] `npx nx run api:e2e` passes: all of Unit 02, 03 and the 16 cases above.
- [ ] `npx prettier --check .` passes.
- [ ] By hand with curl against `nx serve api` (port 3001 if 3000 is busy):
  - [ ] Sign-in shows both `Set-Cookie` headers.
  - [ ] `/me` with the cookie returns `200`, and without it `401`.
  - [ ] The 6th wrong password returns `429`.
  - [ ] Signing in again without the device cookie puts "New sign-in" in Mailpit.
- [ ] The API log has no email, password, token or cookie value: only user and session IDs.
- [ ] No email address or token in Redis keys (`redis-cli --scan --pattern 'vb:rl:*'` shows only hashes and IPs).
- [ ] Context files updated: `code-standards.md` (default-on email gate and `@AllowUnverifiedEmail()`, the `ioredis` location, the new packages), `architecture.md` (limits, new-device rule, missing `Origin` allowed), and the tracker. One commit, `feat(api): sign-in and sessions (unit 04)`, pushed.

## As built (2026-12-23)

| Spec said | Built | Why |
| --- | --- | --- |
| Decorators in separate files | `@Public()`, `@AllowUnverifiedEmail()` and `@CurrentActor()` share `src/common/auth/decorators.ts`; `SessionActor` and its Express `Request` augmentation are in `session-actor.ts` | They are a few lines each and always used together. |
| `authenticate` returns `{ actor, refreshedToken? }` | Returns `{ actor, refreshed }` | The guard already holds the raw token, so it only needs to know whether to set the cookie again. |
| `authenticate` joins the user | Two queries: the session, then the user's `emailVerifiedAt` and `disabledAt` | `sessions.subject_id` has no foreign key (it will also point at staff), so Prisma has no relation to join on. |
| Queue the new-device email from `AuthService` | `EmailVerificationService.queueNewDeviceAlert()` queues it, next to `queueVerificationEmail()`; `AuthService` wraps both in one `queueSafely()` (3 s limit, log and continue) | One place owns the `email` queue. |
| `vb_device` cookie | Set on every sign-in attempt that lacks a valid one, including failed attempts | The device is identified before the password is checked; the cookie holds no personal data. |
| Throttler keys | `vb:rl:{<sha256>:default}:hits`, made by `@nestjs/throttler` | The library hashes the IP and route, so no IP appears in those keys. The sign-in failure keys keep the IP in clear, as the spec says. |
| E2E helpers | `createTestApp({ controllers })` adds the test-only `ProbeController`; new `resetRateLimits()` and `test/support/cookies.ts` | Shared by all three e2e files. |

**Results**

- Migration `20261223172324_sessions` applied: `sessions` table, `session_subject_type` enum and both indexes.
- `nx run-many -t lint stylelint test build`: passes for 6 projects (101 unit tests: api 41, ui 33, shared-util 15, web 8, shared-i18n 3, shared-types 1). The only warning is the existing web bundle budget.
- `nx run api:e2e`: 38 of 38 pass (12 sign-up, 10 email confirmation, 16 sessions), three runs in a row.
- `prettier --check .`: passes.
- By hand with curl against the built API on port 3001:
  - Sign-in returned `200` with `access: ["signed_in","founder"]` and both `Set-Cookie` headers, with the flags in *Design*.
  - `/me` returned `200` with the cookie and `401 auth.unauthenticated` without it.
  - Five wrong passwords returned `401`; the sixth returned `429 auth.tooManyAttempts`.
  - Signing in without the device cookie sent "New sign-in to your account" to Mailpit, with the time in Cameroon time.
  - Sign-out returned `204`; that session then got `401` while the other session still got `200`.
- The API log held only user and session IDs. Redis rate-limit keys held only hashes and the IP.
