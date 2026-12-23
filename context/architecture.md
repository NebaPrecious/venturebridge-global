<!-- System architecture: how VentureBridge Global is structured and how data flows through it. Product rules come from project-overview.md and the v1 spec (spec/); this file decides how they are built. -->

# Architecture

VentureBridge Global is three apps in one **Nx monorepo**:

- a phone-first web app for founders and investors
- an admin back office for the VentureBridge team
- a NestJS API that owns every rule

All three share TypeScript types. No money, contracts or payment details exist anywhere in the system.

**Decided on 2026-12-23:** Nx monorepo · Prisma ORM · server-side sessions (opaque token in an httpOnly cookie).

---

## Stack

| Layer | Technology | Role in this project |
| --- | --- | --- |
| Monorepo | Nx, npm | One repo for web, admin, API and shared libraries. `nx affected` builds and tests only what changed. |
| Language | TypeScript, `strict: true` | Used everywhere. Request, response and status types are shared from `libs/shared/types`. |
| Web app | Ionic + Angular (standalone components) | Founder and investor screens, used in the phone browser. Packaged later with Capacitor for the Play Store and App Store. |
| Admin back office | Angular (standalone components) | Review queues, document viewer, meeting scheduling, audit log and staff management, used on a computer. |
| Internationalisation | Transloco | French and English at runtime, switchable without a reload. Translation files live in `libs/shared/i18n`. |
| Backend API | NestJS (Node.js LTS) | REST API. Handles authentication, authorisation, validation, state transitions, audit logging and enqueuing jobs. |
| Validation | class-validator + class-transformer (Nest `ValidationPipe`, `whitelist: true`, `forbidNonWhitelisted: true`) | Rejects any request body field that is not declared. |
| Database | PostgreSQL 16+ | The system of record for users, identities, applications, listings, requests, meetings, notifications, sessions, the audit log and usage events. |
| ORM / migrations | Prisma | Typed client, schema and migrations. Partial unique indexes and check constraints are added as raw SQL inside Prisma migrations. |
| Password hashing | argon2 (argon2id) | Hashes member and staff passwords. |
| Queue and jobs | BullMQ on Redis, `@nestjs/bullmq`, `@nestjs/schedule` | Email sending with retries, meeting reminders, clean-up and maintenance jobs. |
| Rate limiting | `@nestjs/throttler` with Redis storage | Limits sign-in attempts and other abuse-prone endpoints. |
| File storage | Private S3-compatible object storage (MinIO locally) | ID photos, selfies, business plans, registration documents, financial history and source-of-funds documents. |
| Email | Transactional email provider (**not chosen**) behind an `EmailProvider` adapter | Confirmation links, password resets, status alerts and meeting reminders, in the user's language. |
| Client image compression | `browser-image-compression` (web app) | Shrinks photos on the phone before upload. |
| Analytics | Own `usage_events` table, no third-party tracker | Usage figures for the revenue decision. No personal data is sent to outside analytics. |
| Hosting | **Not chosen**: depends on legal advice about storing personal data outside Cameroon | Must provide Node, PostgreSQL, Redis and S3-compatible storage. |
| AI | **None in version 1** | Screening is done by people. See *Background Tasks and AI*. |

### Local development

`docker compose up` starts PostgreSQL, Redis, MinIO (S3-compatible storage) and Mailpit (catches outgoing email). Run each app with `nx serve web`, `nx serve admin` and `nx serve api`.

- Each service is added to `docker-compose.yml` by the unit that first uses it. Unit 02 added PostgreSQL 16 (container `vb-postgres`), published on host port **5433**, because the development machine already runs its own PostgreSQL on 5432.
- An init script creates a second database, `venturebridge_test`, used only by the e2e tests (`nx run api:e2e`).
- Unit 03 added Redis 7.4 (`vb-redis`, `127.0.0.1:6379`, no volume) and Mailpit (`vb-mailpit`, SMTP `127.0.0.1:1025`, inbox at http://localhost:8025). Both are published on localhost only. The e2e tests use Redis database 1 and send only to `@e2e.example.com`, deleting those messages afterwards.
- Unit 05 moved the API to port **3001** (3000 is often taken on the development machine). `nx serve web` proxies `/api` to it (`apps/web/proxy.conf.json`), so the session cookie is same-origin as in production. The Playwright tests (`nx run web-e2e:e2e`) start their own API on 3002 and web app on 4300, with Redis database 2.
- BullMQ 6 needs `ioredis` installed alongside it. The connection comes from `AppConfig.redisConnection`, parsed from `REDIS_URL`, with the key prefix `vb`.
- Prisma 7 needs the `@prisma/adapter-pg` driver adapter. The CLI reads `apps/api/prisma.config.ts`, and the client is generated into `apps/api/src/generated/prisma`, which is gitignored.

---

## Folder Structure

```
/
├── context/                         # Context files for the AI agent (read before every task)
├── spec/                            # Product spec source (HTML) and build.sh for the PDF
├── VentureBridge_Global_Specification_v1.pdf
├── docker-compose.yml               # postgres, redis, minio, mailpit for local dev
├── nx.json
├── package.json
├── tsconfig.base.json               # Path aliases: @vb/shared-types, @vb/shared-i18n, @vb/shared-util, @vb/ui
│
├── apps/
│   ├── web/                         # Ionic + Angular: founders and investors
│   │   └── src/app/
│   │       ├── core/                # Auth state, HTTP interceptor, route guards, Transloco setup, upload service
│   │       ├── auth/                # welcome, sign-up, sign-in, verify-email, forgot/reset password
│   │       ├── onboarding/          # identity (ID + selfie), shared by both roles
│   │       ├── founder/             # apply, summary, listing status, requests, meetings
│   │       ├── investor/            # source-of-funds, preferences, listings, requests, meetings
│   │       ├── notifications/       # In-app notification list
│   │       ├── profile/             # Language, phone, email, password, sign out everywhere
│   │       └── app.routes.ts
│   │
│   ├── admin/                       # Angular: VentureBridge team back office
│   │   └── src/app/
│   │       ├── core/                # Staff auth state, interceptor, role guards, layout with sidebar
│   │       ├── applications/        # Founder review queue and detail
│   │       ├── investors/           # Investor verification queue and detail
│   │       ├── listings/
│   │       ├── requests/
│   │       ├── meetings/
│   │       ├── audit-log/
│   │       ├── staff/
│   │       └── app.routes.ts
│   │
│   └── api/                         # NestJS
│       ├── prisma/
│       │   ├── schema.prisma
│       │   ├── migrations/
│       │   └── seed.ts              # Dev-only seed: one staff user per role, sample founders/investors
│       └── src/
│           ├── main.ts
│           ├── app.module.ts
│           ├── config/              # Typed env config, validated at startup
│           ├── common/              # Guards, decorators, exception filter, pipes, pagination
│           ├── prisma/              # PrismaService (single client)
│           ├── auth/                # Member + staff sign-in, sessions, email tokens, password reset
│           ├── identity/            # Identity verifications, identities, one-identity rules
│           ├── applications/        # Founder applications, screening, interview, decisions
│           ├── investors/           # Investor profiles, source of funds, verification decisions
│           ├── listings/            # Live listings, investor feed, closing
│           ├── requests/            # Interest requests and their state machine
│           ├── meetings/            # Scheduling, outcomes
│           ├── documents/           # Upload/download URL issuing, storage client
│           ├── notifications/       # In-app notifications + email rendering and sending
│           ├── staff/               # Staff accounts and roles
│           ├── audit/               # Audit log writer and reader
│           ├── usage/               # Usage events writer and figures
│           └── jobs/                # BullMQ processors and repeatable job schedules
│
└── libs/
    ├── shared/types/                # Enums, status unions, request/response interfaces shared by all apps
    ├── shared/i18n/                 # fr.json, en.json (UI) and email copy keys
    ├── shared/util/                 # Pure helpers: FCFA formatting, date formatting, phone formatting
    └── ui/                          # Angular presentational components shared by web and admin
```

---

## System Boundaries

| Folder | Owns | Must not |
| --- | --- | --- |
| `apps/web/` | Founder and investor screens, client-side form validation, image compression, upload progress and resume, displaying API data. | Decide permissions or visibility, compute status transitions, hold secrets, or call storage except through URLs the API issued. |
| `apps/admin/` | Staff screens: queues, document viewer, checklists, scheduling forms, outcome forms, audit log view, staff management. | Same as web. It must also never cache document URLs or store document contents in the browser. |
| `apps/api/src/<feature>/` | Controllers (HTTP only), services (business rules and Prisma access), audience-specific response mappers, the feature's state machine. | Call another feature's Prisma models directly. Cross-feature work goes through the other feature's service. |
| `apps/api/src/common/` | Session guard, role guards, decorators (`@CurrentUser`, `@StaffRoles`), global exception filter, validation setup. | Contain feature logic. |
| `apps/api/src/documents/` | Storage client, object keys, presigned upload/download URLs, upload confirmation, `documents` rows. | Decide who may see a document. It asks the owning feature's service, then enforces the answer. |
| `apps/api/src/audit/` | The only writer of `audit_log`. | Expose update or delete. |
| `apps/api/src/jobs/` | BullMQ processors and schedules. Jobs call feature services. | Contain business rules of their own, or carry personal data in job payloads (IDs only). |
| `apps/api/prisma/` | Schema, migrations (including raw-SQL constraints), dev seed. | Contain production data or real documents. |
| `libs/shared/types/` | Types and enums only: no runtime code beyond `as const` enum objects. | Import Angular, NestJS or Prisma. |
| `libs/shared/i18n/` | Every user-facing string, in `fr` and `en`. | Contain a key that exists in one language but not the other. |
| `libs/shared/util/` | Pure, framework-free functions. | Perform I/O. |
| `libs/ui/` | Presentational Angular components (inputs → outputs). | Inject HTTP services or know about the API. |

**Import rules, enforced with Nx module-boundary lint tags:**

- `apps/*` may import `libs/*`.
- `libs/ui` may import `libs/shared/*`.
- `libs/shared/*` import nothing from the repo.
- No app imports another app.

---

## Storage Model

### What lives where

| Store | Holds | Never holds |
| --- | --- | --- |
| **PostgreSQL** | Every record and every state: users, identities, profiles, verifications, applications, listings, requests, meetings, notifications, sessions (hashed tokens), email tokens (hashed), staff, audit log, usage events, document metadata (`documents` rows). | File contents, plain-text passwords or tokens, payment or bank details. |
| **Object storage** (private bucket) | File bytes for ID photos, selfies, business plans, registration documents, financial history and source-of-funds documents. | Anything public. There are no public objects, no public-read ACLs and no listing access for clients. |
| **Redis** | BullMQ queues and job state, rate-limit counters. | Sessions, user records, document URLs, or any personal data. Job payloads carry IDs only. Redis can be wiped without losing anything that matters. |
| **Browser** (web/admin) | Language preference (`localStorage` `vb.lang`), in-progress form drafts and upload state for resuming. The email just used to sign up (`sessionStorage` `vb.pendingEmail`, this tab only), so Check your inbox can name it and Sign in can fill it in; cleared on sign-in. The session cookie is httpOnly, so scripts cannot read it. | Document contents, document URLs after viewing, or other users' data. |

### Database schema

**Columns arrive just in time.** Each table and column is created by the first unit that uses it, so the live schema is a subset of this section until the build is finished. Unit 02 created `users` (without `identity_id`), and `founder_profiles` and `investor_profiles` with only `user_id` and timestamps.

All tables have `id uuid` primary keys (except `audit_log` and `usage_events`, which use `bigint` identity) and `created_at timestamptz`. Mutable tables also have `updated_at timestamptz`. **Money amounts are `bigint` whole FCFA**, with no decimals and no currency column, because the launch market is FCFA only.

#### Accounts and identity

**`users`**: founder and investor sign-in. **One row per person and email, whatever roles they hold** (decided 2026-12-23): sign-up creates the profile for the chosen role, and the other role is added later from Profile.

| Column | Type | Notes |
| --- | --- | --- |
| email | citext | Unique |
| email_verified_at | timestamptz | Null until the confirmation link is opened. Nothing else is allowed while null. |
| password_hash | text | argon2id |
| full_name | text | As written on the ID card |
| phone | text | E.164, e.g. `+2376XXXXXXXX`. Contact only, never used to sign in. |
| locale | enum `fr` \| `en` | Language for UI and emails |
| identity_id | uuid null | → `identities`. Set when an identity verification is approved. |
| disabled_at | timestamptz null | Set by a super admin, for example during account recovery |

**`identities`**: one real person, created or matched by staff when approving an identity verification.

| Column | Type | Notes |
| --- | --- | --- |
| id_document_type | enum | e.g. `national_id`, `passport` |
| id_document_number | text | **Unique together with `id_document_type`.** This is what links a person's founder and investor accounts. |
| full_name | text | As read from the document by staff |
| date_of_birth | date | Used for the age check |

**`identity_verifications`**: one row per submission of ID front, ID back and selfie.

| Column | Type | Notes |
| --- | --- | --- |
| user_id | uuid | → `users` |
| id_front_document_id, id_back_document_id, selfie_document_id | uuid | → `documents` |
| status | enum `submitted` \| `approved` \| `rejected` | |
| reviewed_by_staff_id | uuid null | → `staff_members` |
| decision_reason | text null | Check constraint: required and non-empty when status is `approved` or `rejected` |
| decided_at | timestamptz null | |

**`founder_profiles`**

| Column | Type | Notes |
| --- | --- | --- |
| user_id | uuid | → `users`, unique |
| identity_id | uuid null | → `identities`, **unique**, so each identity has at most one founder profile |
| founder_type | enum `individual` \| `company` null | Null until the founder chooses on Apply (Units 21–22). Nobody chooses it at sign-up. |

**`investor_profiles`**

| Column | Type | Notes |
| --- | --- | --- |
| user_id | uuid | → `users`, unique |
| identity_id | uuid null | → `identities`, **unique**, so each identity has at most one investor profile |
| planned_amount_fcfa | bigint | Decides the source-of-funds tier |
| funds_tier | enum `basic` \| `documents` \| `enhanced` | Derived from the planned amount and the thresholds in settings |
| preferred_deal_type | enum `loan` \| `profit_sharing` \| null | Default feed filter |
| typical_amount_min_fcfa, typical_amount_max_fcfa | bigint | Shown to founders on requests |
| verification_status | enum `draft` \| `submitted` \| `approved` \| `rejected` | Listings are locked unless `approved` |
| reviewed_by_staff_id, decision_reason, decided_at | | Same rules as `identity_verifications` |

**`staff_members`**: back-office sign-in, kept separate from `users`.

| Column | Type | Notes |
| --- | --- | --- |
| email | citext | Unique |
| password_hash | text | argon2id |
| full_name | text | |
| identity_id | uuid | → `identities`, required. Used to block requests on businesses the staff member reviewed. |
| roles | enum[] | Any of `screening_reviewer`, `meeting_coordinator`, `super_admin` |
| disabled_at | timestamptz null | |

#### Applications, listings, requests and meetings

**`applications`**

| Column | Type | Notes |
| --- | --- | --- |
| founder_profile_id | uuid | → `founder_profiles` |
| status | enum `draft` \| `submitted` \| `under_review` \| `interview_scheduled` \| `approved` \| `rejected` | |
| deal_types | enum[] | Non-empty subset of `loan`, `profit_sharing` |
| amount_needed_fcfa | bigint | > 0 |
| title, town, sector, stage | text / enum | Summary header. `stage` is `idea` or `existing_business`. |
| problem, solution, use_of_funds, key_figures | text | Fixed summary template fields |
| reviewer_staff_id | uuid null | → `staff_members`, set when review starts |
| checklist | jsonb | Screening checklist ticks, keyed by criterion |
| interview_at | timestamptz null | |
| interview_notes | text null | Staff only |
| decision_reason | text null | Required and non-empty when approved or rejected (check constraint) |
| submitted_at, decided_at | timestamptz null | |

**`listings`**: created in the same transaction that approves an application. Holds a snapshot of the summary fields.

| Column | Type | Notes |
| --- | --- | --- |
| application_id | uuid | → `applications`, unique |
| status | enum `live` \| `closed` | The founder-facing "Under review" and "Rejected" come from `applications.status` |
| title, town, sector, stage, problem, solution, use_of_funds, key_figures, deal_types, amount_needed_fcfa | | Snapshot shown to investors |
| went_live_at | timestamptz | |
| closed_at, closed_by_staff_id | | Set by a meeting coordinator after an agreement |

**`interest_requests`**

| Column | Type | Notes |
| --- | --- | --- |
| listing_id | uuid | → `listings` |
| investor_profile_id | uuid | → `investor_profiles` |
| status | enum `pending` \| `declined` \| `accepted` \| `meeting_scheduled` \| `another_meeting_needed` \| `agreed` \| `not_agreed` \| `closed` | `closed` = closed automatically when its listing closed |
| answered_at | timestamptz null | |

Partial unique index (raw SQL): one non-final request per `(listing_id, investor_profile_id)`. Whether an investor may request again after being declined is an open decision.

**`meetings`**

| Column | Type | Notes |
| --- | --- | --- |
| interest_request_id | uuid | → `interest_requests` |
| sequence_number | int | 1 for the first meeting, 2 after "another meeting needed", and so on |
| scheduled_at | timestamptz | Stored in UTC, shown in Africa/Douala time |
| area | text | Shown to both sides, e.g. "Akwa, Douala" |
| address_note | text null | Staff only. The exact address is confirmed by phone. |
| coordinator_staff_id | uuid | → `staff_members` |
| outcome | enum `agreed` \| `another_meeting_needed` \| `not_agreed` \| null | |
| outcome_recorded_at, outcome_recorded_by_staff_id | | |

#### Files, notifications, security and records

**`documents`**: metadata for every stored file.

| Column | Type | Notes |
| --- | --- | --- |
| owner_user_id | uuid | → `users` |
| kind | enum `id_front` \| `id_back` \| `selfie` \| `business_plan` \| `registration` \| `financials` \| `source_of_funds` | |
| application_id | uuid null | Set for `business_plan`, `registration`, `financials` |
| investor_profile_id | uuid null | Set for `source_of_funds` |
| storage_key | text | `{kind}/{uuid}`. Random, with no names or emails in it. |
| mime_type | text | Allowed types: `image/jpeg`, `image/png`, `image/webp`, `application/pdf` |
| size_bytes | bigint | Checked against the per-kind limit |
| status | enum `pending_upload` \| `uploaded` | Becomes `uploaded` only after the API confirms the object exists with the expected size |

| Table | Purpose |
| --- | --- |
| `notifications` | `user_id`, `type`, `params jsonb` (IDs and display values, no contact details), `read_at`, `email_status` (`pending` \| `sent` \| `failed`). This table is the in-app copy and also the outbox for email. |
| `sessions` | `token_hash` (sha256), `subject_type` (`user` \| `staff`), `subject_id`, `device_id_hash`, `ip`, `user_agent`, `last_seen_at`, `expires_at`, `revoked_at`. |
| `email_tokens` | `user_id`, `purpose` (`verify_email` \| `reset_password`), `token_hash`, `expires_at`, `used_at`. Single use. |
| `audit_log` | `bigint` identity id, `actor_type` (`user` \| `staff` \| `system`), `actor_id`, `action` (e.g. `document.viewed`, `application.approved`), `entity_type`, `entity_id`, `metadata jsonb`, `ip`, `created_at`. **Append-only**: the app's database role has `INSERT` and `SELECT` only. |
| `usage_events` | `bigint` identity id, `name`, `properties jsonb` (IDs, enums and amounts only), `created_at`. Event names are listed in `project-overview.md`. |
| `settings` | Key/value set by super admin, e.g. source-of-funds thresholds in FCFA and the minimum age. Thresholds and age stay empty until the lawyer decides them, and the related features refuse to run while they are empty. |

### Object storage

| Bucket | Key pattern | Contents | Who can get a URL |
| --- | --- | --- | --- |
| `vb-identity` | `id_front/{uuid}`, `id_back/{uuid}`, `selfie/{uuid}` | ID card photos and selfies | The owner (own files only) and staff with `screening_reviewer` |
| `vb-applications` | `business_plan/{uuid}`, `registration/{uuid}`, `financials/{uuid}` | Founder application documents | The founder (own files only) and staff with `screening_reviewer` |
| `vb-funds` | `source_of_funds/{uuid}` | Payslips, bank and mobile-money statements | The investor (own files only) and staff with `screening_reviewer`. **Never founders.** |

All buckets:

- Block all public access, with server-side encryption enabled.
- Use CORS that allows `PUT`/`POST` only from the web app origin.
- Have a lifecycle rule that deletes objects whose `documents` row stayed `pending_upload` for more than 24 hours. A clean-up job does the same check against the database.
- **No investor ever gets a URL for anything in `vb-applications` or `vb-funds`.** Investors see listing snapshot fields only.

---

## Data Flows

### 1. Any authenticated API call

```
Web or admin app (HttpClient, credentials included)
        ↓   same-origin /api/* (reverse proxy), cookie __Host-vb_session or __Host-vb_staff_session
SessionGuard: hash cookie → find sessions row (not revoked, not expired, correct subject_type) → attach actor
        ↓
Access guards: email verified? investor verified? staff role allowed?
        ↓
ValidationPipe: DTO whitelist; unknown fields rejected
        ↓
Controller → Service
        ↓   prisma.$transaction
Ownership-scoped read / state-machine transition (UPDATE … WHERE id = ? AND status = <expected>)
  + audit_log insert + usage_events insert + notifications insert
        ↓   commit
Enqueue email job (notification id only)
        ↓
Audience-specific response mapper (e.g. toFounderRequestView) → JSON
```

### 2. Document upload (phone, weak connection)

```
User picks or takes a photo / PDF
        ↓
Web app compresses images (browser-image-compression), checks type and size
        ↓
POST /api/documents/uploads { kind, mimeType, sizeBytes }
        ↓
API checks the actor may upload this kind now → inserts documents row (pending_upload)
  → returns a presigned POST (content-type and content-length-range fixed, expires in 15 min)
        ↓
Web app uploads straight to object storage, shows progress, retries with backoff;
  keeps { documentId } locally so a dropped connection resumes instead of restarting the flow.
  If the presigned POST expired, ask the API for a new one for the same documentId.
        ↓
POST /api/documents/:id/confirm
        ↓
API HEADs the object, checks size and type → status = uploaded → UI shows a clear "Uploaded ✓"
```

### 3. Staff opens a sensitive document

```
Reviewer clicks a document in admin
        ↓
GET /api/admin/documents/:id/view-url
        ↓
StaffAuthGuard + @StaffRoles('screening_reviewer')
        ↓   one transaction
audit_log insert (document.viewed, document id, staff id, ip)
        ↓
Presigned GET, expires in 5 minutes, Content-Disposition: inline
        ↓
Admin opens it in the viewer; the URL is not stored anywhere
```

### 4. Interest request to closed listing

```
Investor taps "I'm interested"
        ↓
POST /api/listings/:id/requests
        ↓
Checks: investor verification approved · listing live · investor identity ≠ founder identity ·
        investor identity ≠ identity of the staff member who reviewed the application ·
        no open request already
        ↓
interest_requests (pending) + notification for the founder + usage event
        ↓
Founder accepts or declines (request must still be pending)
        ↓
accepted → appears in the meeting coordinator queue
        ↓
Coordinator creates a meeting → request: meeting_scheduled → both sides notified
        ↓
Coordinator records outcome → agreed / another_meeting_needed (new meeting) / not_agreed
        ↓
After "agreed": coordinator confirms with the founder by phone → closes listing
        ↓   one transaction
listing: closed · all open requests on it: closed · notifications · audit · usage event
```

### 5. Notification

```
Service inserts a notifications row inside the business transaction (email_status = pending)
        ↓   after commit
email queue job { notificationId }
        ↓
Processor loads the notification and the user's locale → renders template (fr/en) → EmailProvider.send
        ↓
email_status = sent, or retried up to 5 times with exponential backoff, then failed
        ↓
Repeatable sweep (every 5 min): re-enqueue rows still pending after 5 min (in case of a lost enqueue)
```

---

## Auth and Access Model

### Authentication

| Item | Members (founders and investors) | Staff |
| --- | --- | --- |
| Sign-in | Email + password at `/api/auth/sign-in` | Email + password at `/api/admin/auth/sign-in` |
| Account creation | Self sign-up | Created by a super admin only. There is no self sign-up. |
| Session cookie | `__Host-vb_session` on the web app host | `__Host-vb_staff_session` on the admin host |
| Cookie flags | `HttpOnly; Secure; SameSite=Lax; Path=/` | `HttpOnly; Secure; SameSite=Strict; Path=/` |
| Session lifetime | 30 days, sliding (extended on use, at most once per hour) | 12 hours absolute, 30 minutes idle |
| Token | 32 random bytes, base64url. Only its sha256 is stored. | Same |

- **Same-origin API.** Each front end reaches the API at its own `/api/*` path through a reverse proxy, so cookies stay first-party and no CORS credentials are needed. For state-changing requests, the API also rejects any `Origin` header that is not the expected host (`403 request.originNotAllowed`). A request with no `Origin` header is allowed (decided 2026-12-23).
- **Passwords.** Hashed with argon2id. Minimum 10 characters. Checked against a bundled list of common passwords. Never logged.
- **Rate limits.** At most 5 failed sign-ins per account per 15 minutes, and 20 per IP per 15 minutes (fixed windows from the first failure); the next attempt gets `429 auth.tooManyAttempts`, even with the right password. A successful sign-in clears the account's count. Sign-up and resending the confirmation email are limited to 10 requests per hour per IP each (`429 request.rateLimited`, decided 2026-12-23). Password reset requests get a limit in Unit 06.
- **Sign-in answers.** An unknown email and a wrong password both give `401 auth.invalidCredentials` (an unknown email is checked against a dummy hash, for similar timing). A disabled account gets `403 auth.accountDisabled`, only after the correct password; its existing sessions stop working. Members with an unconfirmed email may sign in.
- **Session lifetime.** 30 days, sliding: extended on use at most once an hour, when the cookie is also set again.
- **Email confirmation.** The link token is valid for 24 hours and works once, and only the newest link works. Until the email is confirmed, a signed-in member gets `403 auth.emailNotVerified` everywhere except `GET /api/me`, `sign-out` and `sign-out-everywhere` (plus the public `verify-email` and `resend`). Resend takes `{ email }` (sign-up does not sign people in), always answers 204, and sends nothing within 60 s of the last link (decided 2026-12-23). In the web app, `/verify-email?token=…` is the Confirm email page and `/verify-email` without a token is Check your inbox (two pages on one path, chosen by a `canMatch` guard). Confirm email removes the token from the address bar at once.
- **Password reset.** The token is valid for 30 minutes and works once. A successful reset revokes all of that user's sessions.
- **Sensitive changes.** Changing email, phone or password requires the current password in the same request. An email change sends a new confirmation to the new address and an alert to the old one.
- **New device alert.** A long-lived random `vb_device` cookie (400 days, kept on sign-out) is stored as `device_id_hash` on sessions. Signing in with a hash the user has never had before sends an email alert, except on the account's very first sign-in (decided 2026-12-23). The email gives the time in Cameroon time, not the IP or browser.
- **Sign out everywhere.** Sets `revoked_at` on all of the subject's sessions.
- **Lost email access.** There is no self-service route. A super admin re-verifies ID, then changes the email. The change is audited.
- **App-store build (later).** The same opaque token is sent as `Authorization: Bearer` and stored with Capacitor secure storage. The server side is unchanged.

### Access levels for members

The API checks these in order. Each one is a guard or decorator in `apps/api/src/common/`.

| Level | Requirement | Unlocks |
| --- | --- | --- |
| Signed in | Valid session | `GET /api/me`, sign-out, sign-out everywhere |
| Email confirmed | `users.email_verified_at` set | Onboarding, identity upload |
| Founder | Has a `founder_profiles` row | Applications, own listing, incoming requests, own meetings |
| Verified investor | `investor_profiles.verification_status = approved` and identity verification approved | Listings feed, listing detail, sending requests, own requests and meetings |

### Ownership rules

- **Every member query is scoped to the actor in the service.** For example: `where: { id, founderProfile: { userId: actor.userId } }`. A record that exists but belongs to someone else returns **404**, not 403, so IDs cannot be probed.
- **The founder side of a request** is reached through `listing → application → founder_profile.user_id`. The investor side is reached through `investor_profile.user_id`.
- **Visibility is decided by response mappers, one per audience.** Examples: `toInvestorListingView`, `toFounderListingView`, `toFounderRequestView`, `toInvestorRequestView`, `toMeetingView`, `toStaffApplicationView`. Controllers never return Prisma objects.

| Data | Investor sees | Founder sees | Staff sees |
| --- | --- | --- | --- |
| Listing | Snapshot summary fields, deal types, amount, town, sector | The same, plus its status | Everything |
| Founder's name, email, phone | Never | Own | Yes |
| Application documents and interview notes | **Never** | Own documents (not interview notes) | `screening_reviewer` |
| Interest request | Own requests and statuses | "Verified investor" plus the fields allowed by the open decision. **Never the investor's name, email, phone or user ID.** | Yes |
| Investor's source-of-funds documents | Own | **Never** | `screening_reviewer` |
| Meeting | Date, time, area, status | Date, time, area, status | Everything, including `address_note` |

### Staff permissions

| Action | screening_reviewer | meeting_coordinator | super_admin |
| --- | :---: | :---: | :---: |
| Review founder applications, view their documents, record interview, approve or reject | ✓ | | |
| Review investor and identity verifications, view their documents, approve or reject | ✓ | | |
| See accepted requests, schedule meetings, record outcomes | | ✓ | |
| Close a listing after agreement | | ✓ | |
| View listings and requests (read-only lists) | ✓ | ✓ | ✓ |
| Manage staff accounts and roles | | | ✓ |
| Account recovery (change email after ID re-check, disable user) | | | ✓ |
| Platform settings (thresholds, minimum age) | | | ✓ |
| Read the audit log | | | ✓ |

A staff member can hold several roles. `super_admin` does **not** automatically include screening or meeting actions: those roles have to be granted explicitly, so every decision has an accountable reviewer.

---

## Background Tasks and AI

### AI

**There is no AI in version 1.** No machine-learning or LLM service screens applications, checks documents, matches investors or writes text. Every approval, rejection and verification is a decision by a named person. If AI is added later, for example as a document-forgery hint, it must only *assist* a reviewer, and it needs a legal check on sending ID documents to a third party first.

### Queues and jobs (BullMQ on Redis)

| Queue / job | Trigger | What it does | Retries |
| --- | --- | --- | --- |
| `email` → `send-notification` | After a transaction that inserted a `notifications` row | Renders the template in the user's locale and sends it through `EmailProvider` | 5 attempts, exponential backoff starting at 30 s, then `email_status = failed` and an error log |
| `email` → `send-auth-email` | Sign-up, resend, reset, new device, email change | Confirmation, reset and alert emails. These are not stored as in-app notifications. **The payload is `{ kind: 'verify_email', userId }` or `{ kind: 'new_device', userId, sessionId }`, IDs only: the job creates any link token itself** (only its sha256 is stored), so no token ever sits in Redis. Creating a token marks that user's earlier unused tokens of the same purpose as used. | Same |
| `maintenance` → `email-outbox-sweep` | Every 5 min | Re-enqueues notifications still `pending` after 5 min | — |
| `maintenance` → `meeting-reminders` | Hourly | Emails and notifies both sides ahead of a scheduled meeting. Timing default: 24 h before, editable in settings. | Via `email` queue |
| `maintenance` → `abandoned-uploads` | Hourly | Deletes `pending_upload` documents older than 24 h and their objects | 3 |
| `maintenance` → `expire-tokens-and-sessions` | Daily 02:00 Africa/Douala | Deletes expired email tokens and sessions expired more than 30 days ago | 3 |
| `maintenance` → `expire-requests` | Daily | **Disabled** until the request-expiry decision is made. When enabled, closes `pending` requests older than N days and notifies both sides. | 3 |
| `maintenance` → `retention-purge` | Daily | **Disabled** until legal advice sets retention periods. When enabled, deletes the documents of rejected applicants and of closed or inactive accounts after the set period. | 3 |

**Job rules:**

- Payloads contain IDs only.
- Processors are idempotent, so running one twice does not send twice: each processor checks `email_status` and record state before acting.
- Every repeatable job takes a Redis lock, so only one instance runs at a time.

---

## Key Integration Patterns

### Prisma: state transition in a transaction

```typescript
// apps/api/src/requests/requests.service.ts
// Every status change uses a conditional update so two staff members (or a double tap)
// cannot both move the same record.
async accept(actor: MemberActor, requestId: string): Promise<FounderRequestView> {
  return this.prisma.$transaction(async (tx) => {
    const request = await this.findOwnedByFounderOrThrow(tx, actor, requestId); // 404 if not theirs
    assertTransition('interest_request', request.status, 'accepted');            // throws on illegal move

    const updated = await tx.interestRequest.updateMany({
      where: { id: request.id, status: 'pending' },
      data: { status: 'accepted', answeredAt: new Date() },
    });
    if (updated.count !== 1) throw new ConflictException('request.alreadyAnswered');

    await this.audit.write(tx, { actor, action: 'request.accepted', entity: ['interest_request', request.id] });
    await this.usage.record(tx, 'interest_request_answered', { requestId: request.id, answer: 'accepted' });
    await this.notifications.create(tx, { userId: request.investorUserId, type: 'request.accepted', params: { listingId: request.listingId } });

    return toFounderRequestView({ ...request, status: 'accepted' });
  });
}
```

### Object storage: issuing a view URL

```typescript
// apps/api/src/documents/documents.service.ts
async createStaffViewUrl(staff: StaffActor, documentId: string): Promise<{ url: string; expiresInSeconds: number }> {
  const doc = await this.prisma.document.findUniqueOrThrow({ where: { id: documentId } });
  return this.prisma.$transaction(async (tx) => {
    await this.audit.write(tx, { actor: staff, action: 'document.viewed', entity: ['document', doc.id] });
    const url = await this.storage.presignGet(bucketFor(doc.kind), doc.storageKey, { expiresInSeconds: 300 });
    return { url, expiresInSeconds: 300 };
  });
}
```

### Email provider adapter

```typescript
// apps/api/src/notifications/email/email-provider.ts
// The provider is chosen later; swap the implementation, not the callers.
export interface EmailProvider {
  send(message: { to: string; subject: string; html: string; text: string }): Promise<{ providerMessageId: string }>;
}
// Local dev: SmtpEmailProvider → Mailpit. Production: <ChosenProvider>EmailProvider.
```

### State machines

Each stateful entity has one transition table in `apps/api/src/<feature>/<feature>.state.ts`, and `assertTransition` is the only way to check a move.

| Entity | Allowed transitions |
| --- | --- |
| Application | `draft → submitted → under_review → interview_scheduled → approved \| rejected`. `under_review → rejected` is also allowed. |
| Investor verification | `draft → submitted → approved \| rejected` |
| Listing | `live → closed` |
| Interest request | `pending → accepted \| declined \| closed`; `accepted → meeting_scheduled \| closed`; `meeting_scheduled → agreed \| not_agreed \| another_meeting_needed`; `another_meeting_needed → meeting_scheduled`; open requests → `closed` when the listing closes |

---

## Invariants

Rules the codebase must never violate. A change that breaks one of these is wrong even if the tests pass.

1. **No money, no contracts.** No table, column, DTO, endpoint, screen or form field may hold or ask for payments, bank account numbers, mobile-money numbers, card details, fees, contract text or signatures. The only amounts in the system are `amount_needed_fcfa`, `planned_amount_fcfa` and the typical-amount range, all stored as `bigint` whole FCFA.
2. **Contact details stay off the app.** No founder-facing response, email or notification contains an investor's name, email, phone or user ID. No investor-facing one contains the founder's. Contact is exchanged only at the in-person meeting. `notifications.params` never stores contact details.
3. **Documents stay with the right people.** Investors never receive a URL for, or any content of, application documents (business plan, registration, financials) or interview notes. Founders never receive anything from source-of-funds documents. Users get URLs only for their own files. Staff get URLs only with the `screening_reviewer` role.
4. **The API is the only gatekeeper.** Every permission, ownership and visibility rule is enforced in `apps/api`. Guards in the Angular apps are for user experience only and are never the protection.
5. **Responses go through audience mappers.** Controllers never return Prisma entities or spread database rows into JSON. Each audience has its own mapper with an explicit field list.
6. **Member queries are scoped to the actor.** No service method fetches a member-owned record by ID alone. Records the actor does not own return 404.
7. **Status changes go through the state machine, in a transaction.** Every change of an application, verification, listing or request status calls `assertTransition` and uses a conditional `updateMany … where status = <expected>`. The audit, usage and notification rows are written in the same transaction.
8. **Every sensitive view and every decision is audited.** Issuing a document URL to staff, and every approve, reject, schedule, outcome, close, role change and account recovery, writes to `audit_log` in the same transaction. Nothing updates or deletes `audit_log` rows, and the database role does not have those rights.
9. **Every decision has a person and a reason.** Approvals and rejections store `reviewed_by_staff_id` / `reviewer_staff_id` and a non-empty `decision_reason`, enforced by a database check constraint as well as the DTO.
10. **One person, at most one of each account, and no self-dealing.** `founder_profiles.identity_id` and `investor_profiles.identity_id` are unique. A request is refused if the investor's identity equals the founder's identity, or the identity of the staff member who reviewed that application.
11. **Storage is private, and URLs are short-lived.** There are no public buckets or objects. Object keys are random UUIDs with no names or emails. View URLs expire in 5 minutes or less. Upload URLs expire in 15 minutes or less and are fixed to one key, one content type and a size limit.
12. **Secrets are never stored in plain text.** Passwords use argon2id. Session and email tokens are stored only as sha256 hashes. None of these values, cookies or presigned URLs appear in logs.
13. **No personal data in Redis or job payloads.** Jobs carry IDs and are idempotent. Redis can be wiped without losing records.
14. **Everything is bilingual.** Every user-facing string, including validation and error messages and email templates, comes from `libs/shared/i18n` with both `fr` and `en` keys. Amounts are formatted only with the shared FCFA formatter (`3 500 000 FCFA`). Times are shown in Africa/Douala time.
15. **Module boundaries hold.** Apps never import from other apps. `libs/shared/*` stays framework-free. API features use other features through their services, never through those features' Prisma models.

---

## Open Decisions Affecting Architecture

Do not settle these in code. Ask first.

- Whether an investor may send a new request on a listing after being declined, or after a `not_agreed` outcome.
- Whether a rejected founder can apply again, or a rejected investor or identity verification can be resubmitted, and after how long. Until this is decided, `rejected` is final in every state machine.
- What founders see on a request beyond "Verified investor" (preferred deal type, typical amount). This changes `toFounderRequestView`.
- Request expiry period, which enables the `expire-requests` job.
- Source-of-funds thresholds and minimum age, which go in `settings`.
- Data retention periods, which enable the `retention-purge` job.
- Email provider and hosting region, which depend on the data-location legal answer.
- Admin back office language: French, English, or both like the web app.
