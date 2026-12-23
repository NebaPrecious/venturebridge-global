<!-- Code standards: rules the agent must follow when writing code for VentureBridge Global. Structure and invariants live in architecture.md; product rules in project-overview.md. If a rule here conflicts with architecture.md invariants, the invariant wins. -->

# Code Standards

These are the implementation rules for the whole Nx monorepo: `apps/web`, `apps/admin`, `apps/api` and `libs/*`. The AI agent follows them in every session, with no exceptions unless this file is updated first. They exist to stop patterns drifting between sessions.

---

## Engineering Mindset

- **Read before writing.** At the start of every task, read `context/progress-tracker.md`, then the section of `build-plan.md` for the current feature, then any `architecture.md` sections it touches.
- **Build one feature at a time, in `build-plan.md` order.** Finish UI, logic, tests and context updates for one feature before starting the next.
- **Only build what the current feature needs.** No "while I'm here" refactors and no extra endpoints, columns or screens.
- **Never decide an open decision.** If a task depends on one (see the *Open Decisions* sections of `project-overview.md` and `architecture.md`), stop and ask. Do not pick a default in code.
- **Choose simple, readable code over clever code.** If a reviewer needs a comment to follow the control flow, rewrite it.
- **Finish by updating context.** Every session ends by updating `progress-tracker.md`. If components were added, update `ui-registry.md` too. If structure changed, update `architecture.md`.

---

## Language and Type Safety (TypeScript, everywhere)

- `tsconfig.base.json` enables `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `exactOptionalPropertyTypes` and `noPropertyAccessFromIndexSignature`. Never turn any of these off, globally or per file.
- **Never use `any`.** Use `unknown` and narrow it. `// @ts-ignore` and `// @ts-expect-error` are banned outside test files.
- **No non-null assertions (`!`).** Handle the `null` or `undefined` case explicitly.
- **No TypeScript `enum`.** Use `as const` objects with a derived union type, defined in `libs/shared/types`:

  ```typescript
  export const REQUEST_STATUS = ['pending', 'declined', 'accepted', 'meeting_scheduled',
    'another_meeting_needed', 'agreed', 'not_agreed', 'closed'] as const;
  export type RequestStatus = (typeof REQUEST_STATUS)[number];
  ```

- **Status and enum values are `snake_case` strings.** They are identical in the database, the API and the front ends. Never translate them between layers.
- **Exported functions and every service method declare their return type explicitly.** Parameters are always typed.
- **Use `const` by default.** Use `let` only when the variable is reassigned, and never `var`.
- **Use `readonly` on properties that never change after construction**, including injected services in NestJS constructors.
- **Use `===` and `!==` only.**
- **Use `switch` with an exhaustiveness check** when branching on a union:

  ```typescript
  default: { const unreachable: never = status; throw new Error(`Unhandled status: ${unreachable}`); }
  ```

- **No default exports.** Use named exports only, to keep imports greppable.
- **Prefer `async`/`await` over `.then()` chains** in the API. In Angular, use RxJS for HTTP streams and signals for state (see *Angular Patterns*).

---

## Formatting and Linting

- **Prettier:** `printWidth: 110`, `singleQuote: true`, `trailingComma: 'all'`, `semi: true`. Run on save and in CI.
- **ESLint:**
  - `@nx/eslint-plugin` with `@nx/enforce-module-boundaries`. Tags: `type:app`, `type:ui`, `type:shared`, `type:e2e`, plus `scope:web`, `scope:admin`, `scope:api`. `type:e2e` projects (Playwright) may depend on `type:shared` only.
  - `typescript-eslint` `strict-type-checked`.
  - `@angular-eslint` recommended + template accessibility rules.
- CI runs `nx affected -t lint test build`. A warning is treated as an error.

---

## File and Folder Naming

| Thing | Convention | Example |
| --- | --- | --- |
| Folders | kebab-case | `source-of-funds/`, `audit-log/` |
| All file names | kebab-case + type suffix | `listing-card.component.ts` |
| Angular routed page | `<name>.page.ts` (+ `.html`, `.scss`) | `sign-in.page.ts`, `listing-detail.page.ts` |
| Angular component | `<name>.component.ts` | `status-chip.component.ts` |
| Angular data service | `<feature>.api.ts` (HTTP calls only) | `listings.api.ts` |
| Angular state service | `<feature>.store.ts` (signals) | `session.store.ts` |
| Angular guard / interceptor | `<name>.guard.ts` / `<name>.interceptor.ts` | `verified-investor.guard.ts` |
| Angular routes | `<feature>.routes.ts` | `founder.routes.ts` |
| Nest module / controller / service | `<feature>.module.ts`, `.controller.ts`, `.service.ts` | `requests.controller.ts` |
| Nest admin controller | `<feature>.admin.controller.ts` | `applications.admin.controller.ts` |
| Nest DTO | `dto/<verb>-<noun>.dto.ts` | `dto/schedule-meeting.dto.ts` |
| Nest response mapper | `<feature>.mapper.ts` | `requests.mapper.ts` |
| State machine | `<feature>.state.ts` | `requests.state.ts` |
| BullMQ processor | `jobs/<queue>.processor.ts` | `jobs/email.processor.ts` |
| Unit test | next to the file, `.spec.ts` | `requests.service.spec.ts` |
| API e2e test | `apps/api/test/<feature>.e2e-spec.ts` | `requests.e2e-spec.ts` |
| Playwright test | `apps/<app>-e2e/src/<flow>.spec.ts` | `founder-onboarding.spec.ts` |

| Code identifiers | Convention | Example |
| --- | --- | --- |
| Classes, interfaces, types | PascalCase | `FounderRequestView` |
| Variables, functions, methods | camelCase | `findOwnedByFounderOrThrow` |
| True constants | UPPER_SNAKE_CASE | `VIEW_URL_TTL_SECONDS = 300` |
| Booleans | `is`/`has`/`can` prefix | `isVerified`, `canSendRequest` |
| Money fields | suffix `Fcfa` (API/TS) or `_fcfa` (DB) | `amountNeededFcfa` / `amount_needed_fcfa` |
| Date-time fields | suffix `At` / `_at` | `scheduledAt` / `scheduled_at` |
| Prisma models | PascalCase singular, `@@map` to snake_case plural table | `model InterestRequest { … @@map("interest_requests") }` |
| Prisma fields | camelCase, `@map` to snake_case column | `answeredAt DateTime? @map("answered_at")` |
| JSON over the API | camelCase keys | `{ "amountNeededFcfa": 3500000 }` |
| i18n keys | dot.separated, lowerCamel segments, grouped by screen | `founder.requests.emptyPending` |
| Error codes | `<feature>.<lowerCamelReason>` | `request.alreadyAnswered` |
| Audit actions | `<entity>.<pastTenseVerb>` | `application.approved`, `document.viewed` |
| Usage events | snake_case | `interest_request_sent` |

**One exported class or component per file.** A file over **300 lines** is split before more is added.

---

## File Organisation

### Angular feature folder (web and admin)

```
apps/web/src/app/founder/
├── founder.routes.ts                 # Lazy routes for this feature
├── data-access/
│   ├── applications.api.ts           # HttpClient calls only, returns Observable<ResponseType>
│   └── founder-requests.api.ts
├── pages/
│   ├── apply/apply.page.ts           # Routed, "smart": injects api/store, holds page state
│   ├── listing-status/listing-status.page.ts
│   └── requests/requests.page.ts
└── components/
    └── request-card/request-card.component.ts   # Presentational: inputs and outputs only
```

- **Pages** inject services and own page state.
- **Components** in `components/` and in `libs/ui` never inject HTTP services. They receive data through `input()` and emit through `output()`.
- A component used by both `web` and `admin` moves to `libs/ui`. A component used by two features in one app moves to `apps/<app>/src/app/shared/`.

### NestJS feature folder

```
apps/api/src/requests/
├── requests.module.ts
├── requests.controller.ts            # Member routes: /api/founder/requests, /api/investor/...
├── requests.admin.controller.ts      # Staff routes: /api/admin/requests
├── requests.service.ts               # Business rules + Prisma access
├── requests.state.ts                 # Transition table + assertTransition
├── requests.mapper.ts                # toFounderRequestView, toInvestorRequestView, toStaffRequestView
├── dto/
│   └── list-requests-query.dto.ts
└── requests.service.spec.ts
```

### Order inside a file

**Angular component:**

```typescript
// 1. Angular / framework imports  2. Third-party imports  3. @vb/* lib imports  4. Relative imports
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import type { FounderRequestView } from '@vb/shared-types';
import { formatFcfa } from '@vb/shared-util';

@Component({
  selector: 'vb-request-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoPipe],
  templateUrl: './request-card.component.html',
  styleUrl: './request-card.component.scss',
})
export class RequestCardComponent {
  // 1. inputs / outputs  2. injected services  3. signals / computed  4. lifecycle  5. methods
  readonly request = input.required<FounderRequestView>();
  readonly accept = output<string>();
  readonly decline = output<string>();
  readonly typicalAmount = computed(() => formatFcfa(this.request().typicalAmountMinFcfa));
}
```

**NestJS service:** constructor (injected `private readonly` dependencies) → public methods in the order of the flow → private helpers at the bottom.

---

## Angular Patterns (web and admin)

- **Standalone components only.** No `NgModule`s. Routes lazy-load with `loadComponent` / `loadChildren` from `<feature>.routes.ts`.
- **Every component uses `ChangeDetectionStrategy.OnPush`.**
- **Use `inject()`, not constructor injection,** in components, guards, interceptors and services.
- **Use signal-based APIs:** `input()`, `input.required()`, `output()`, `model()`, `signal()`, `computed()`. Do not use `@Input()`/`@Output()` decorators.
- **Use built-in control flow** (`@if`, `@for (…; track item.id)`, `@switch`). `*ngIf` and `*ngFor` are not used. Every `@for` has a `track` on a stable ID and an `@empty` block.
- **HTTP:**
  - `*.api.ts` services return `Observable<T>`.
  - Pages turn them into state with `toSignal()` or `rxResource`, or subscribe with `takeUntilDestroyed()`.
  - Never call `.subscribe()` without a teardown.
- **Forms:** typed reactive forms built with `inject(NonNullableFormBuilder)`. No template-driven forms. Client validators mirror the API DTO (same min lengths and patterns), but the API stays the authority.
- **Every async action shows four states:** idle, loading (button disabled with a spinner, so a double tap cannot fire twice), success and error. The *Error Handling* section says what each error shows.
- **No direct DOM access** (`document.querySelector`, `ElementRef.nativeElement` mutation). Use bindings, or Angular CDK if unavoidable.
- **No business rules in templates.** Derive values in `computed()` and keep templates to binding and display.
- **HTTP:** pages call relative `/api/...` URLs through a data-access service. In development, `apps/web/proxy.conf.json` forwards `/api` to the API on port 3001, so the session cookie is same-origin, as in production. `apiInterceptor` sends cookies, times out after 30 s and turns every failure into an `ApiError` (`toApiError`): offline, a timeout, or a 502/503/504 without the API's error body counts as a connection error.
- **Routing guards** (`email-verified.guard.ts`, `founder.guard.ts`, `verified-investor.guard.ts`, `staff-role.guard.ts`) only redirect, for user experience. The API enforces access anyway (architecture invariant 4).
- **Ionic (web app only):**
  - Import each component from its own entry point: `import { IonButton } from '@ionic/angular/ion-button'`. Never from the `@ionic/angular` root (ESLint `no-restricted-imports`): it re-exports every component wrapper from one file, so a single root import puts every Ionic component used anywhere into the first screen's bundle (+285 kB in Unit 05).
  - Ionic is set up with `provideIonic()` from `apps/web/src/app/core/ionic/` (Ionic's `provideIonicAngular` without the root import). Add `ModalController` and `PopoverController` there when the first modal or popover arrives.
  - Use `ion-router-outlet`, `ion-tabs` for the bottom tab bar, `ion-header`/`ion-toolbar` for the top app bar, and `ion-content` for every page.
  - Do not use Capacitor plugins in version 1, which is web only.
- **The admin app does not use Ionic.** It uses plain Angular with `libs/ui` components and Angular CDK (for example tables and overlays).
- **Translation:**
  - Every visible string goes through Transloco: `{{ 'founder.requests.title' | transloco }}` in templates, `TranslocoService.translate()` in code.
  - No hard-coded French or English in templates, components, toasts or validators.
  - Missing-key handling throws in development builds.

---

## NestJS Patterns (api)

- **Each feature has one module** (`RequestsModule`) and exports only its service, never its Prisma access.
- **Controllers stay thin.** They parse input (DTO), read the actor (`@CurrentMember()` / `@CurrentStaff()`), call one service method and return the result. No Prisma calls, no `if` business logic and no mapping inside a controller.
- **Services own the rules:**
  - They read and write through `PrismaService` and take the actor as their first argument: `accept(actor: MemberActor, requestId: string)`.
  - Methods that take part in an outer transaction accept `tx: Prisma.TransactionClient` as their first argument instead of using `this.prisma`.
- **Mappers own visibility.**
  - Every response passes through a function in `<feature>.mapper.ts` that builds a new object field by field.
  - Never `return entity`, `{ ...entity }` or `omit(entity, …)`. Copy only the allowed fields.
- **State machines own transitions.**
  - `<feature>.state.ts` exports the `TRANSITIONS` table and `assertTransition(from, to)`.
  - Services call `assertTransition`, then do a conditional `updateMany({ where: { id, status: from } })` and check `count === 1`.
- **Guards and decorators come from `common/`:**
  - Use `@Public()` for unauthenticated routes. All others require a session by default, because the global `SessionGuard` is registered with `APP_GUARD`.
  - **A confirmed email is required by default** on every signed-in route (global `EmailVerifiedGuard`, decided 2026-12-23). Only `@AllowUnverifiedEmail()` routes skip it: `GET /api/me`, `sign-out` and `sign-out-everywhere`. Keep that list short.
  - The global guards run in this order: `OriginGuard` → `SessionGuard` → `EmailVerifiedGuard`. Read the signed-in member with `@CurrentActor()`.
  - Further member access: `@RequireFounder()`, `@RequireVerifiedInvestor()` (later units).
  - Staff access: `@StaffRoles('screening_reviewer')`, applied at class level on `*.admin.controller.ts` and narrowed per method when needed.
- **Validation:**
  - Global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
  - Every body and query has a DTO class with `class-validator` decorators. Route `:id` params use `ParseUUIDPipe`.
- **Configuration:**
  - Read only through the typed `AppConfig` service in `config/`. `process.env` appears only in `config/`.
  - The config class is validated at startup, and the app refuses to boot if a required variable is missing.
- **Background work:** services enqueue jobs with IDs only, after the transaction commits. Processors call services and contain no rules of their own.
- **Time:**
  - Inject a `Clock` (`now(): Date`) instead of calling `new Date()` in services, so tests can control time.
  - Mappers and DTOs format dates as ISO 8601 UTC strings.

---

## API Route Structure

### Conventions

- **Base path** `/api`. Member routes live under `/api/...` and staff routes under `/api/admin/...`. Staff routes accept only staff sessions and member routes only member sessions.
- **No version segment in version 1,** which is web only. Before the first app-store release, breaking changes go under `/api/v2`, and `/api` stays working for installed apps.
- **Resources are plural nouns in kebab-case:** `/api/investor/listings`, `/api/admin/identity-verifications`.
- **Reads:** `GET`. **Edits to a draft or profile:** `PATCH` with a partial DTO. **Creating:** `POST` on the collection.
- **Status changes are action endpoints:** `POST /<resource>/:id/<verb>` (`/accept`, `/approve`, `/close`). Never `PATCH { status }`.
- **Role-scoped prefixes for members:** `/api/founder/...` and `/api/investor/...` return only the caller's own data or what that role may see. There is no `userId` in member URLs; the owner always comes from the session.
- **Lists use cursor pagination:** `?cursor=<opaque>&limit=20`. Default limit 20, maximum 50. Filters are query parameters (`?status=pending&dealType=loan`).
- **Response envelope:**

  ```jsonc
  // 200 / 201: single item
  { "data": { "id": "…", "status": "accepted" } }
  // 200: list
  { "data": [ … ], "meta": { "nextCursor": "…" | null } }
  // 4xx / 5xx: produced only by the global exception filter
  { "error": { "code": "request.alreadyAnswered", "fields": { "reason": ["required"] } } }
  ```

- **Status codes:**

  | Code | When |
  | --- | --- |
  | 200 | Read or action succeeded |
  | 201 | Resource created |
  | 204 | Sign-out, mark-read and similar actions with no body |
  | 400 | DTO validation failed (`error.code = "validation.failed"`, with `fields`) |
  | 401 | No valid session |
  | 403 | Signed in but at the wrong level, e.g. email not confirmed or investor not verified (`code` says which) |
  | 404 | Not found **or not owned by the caller** |
  | 409 | Illegal state transition or a duplicate (`request.alreadyAnswered`, `request.alreadyOpen`) |
  | 422 | Valid shape, but a business rule refuses (`request.ownListing`, `request.reviewerConflict`) |
  | 429 | Rate limited |

- **Idempotency for weak connections:**
  - `POST /api/investor/listings/:id/requests` returns the existing open request (200) if one exists, instead of creating a duplicate.
  - After a timeout, the client fetches the resource's current state before retrying an action.

### Route map

**Public and session (member)**

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/sign-up` | Create account (role, name, email, phone, password, locale) |
| POST | `/api/auth/sign-in` | Start session |
| POST | `/api/auth/sign-out` | End this session |
| POST | `/api/auth/sign-out-everywhere` | Revoke all sessions |
| POST | `/api/auth/verify-email` | Confirm email with token |
| POST | `/api/auth/verify-email/resend` | Resend confirmation link |
| POST | `/api/auth/password/forgot` | Send reset link. Always 204, so it never reveals whether an email exists. |
| POST | `/api/auth/password/reset` | Set new password with token |
| GET | `/api/me` | Current member, profiles and access levels |
| PATCH | `/api/me` | Update `locale` |
| POST | `/api/me/email` · `/api/me/phone` · `/api/me/password` | Sensitive changes (body includes `currentPassword`) |

**Identity and documents (member)**

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/documents/uploads` | Create a `pending_upload` document and return a presigned POST |
| POST | `/api/documents/:id/upload-url` | New presigned POST for the same document (resume after expiry) |
| POST | `/api/documents/:id/confirm` | Verify the object exists and mark it `uploaded` |
| GET | `/api/documents/:id/view-url` | Short-lived URL for the caller's **own** document |
| POST | `/api/identity/verifications` | Submit ID front, ID back and selfie document IDs |
| GET | `/api/identity/verifications/current` | Status of the latest submission |

**Founder**

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/founder/applications` | Create a draft application |
| GET | `/api/founder/applications/current` | Current application with status timeline |
| PATCH | `/api/founder/applications/:id` | Edit draft fields and summary (only while `draft`) |
| POST | `/api/founder/applications/:id/submit` | `draft → submitted` |
| GET | `/api/founder/listing` | Own listing and its status |
| GET | `/api/founder/requests?status=` | Incoming requests, without investor identity |
| POST | `/api/founder/requests/:id/accept` · `/decline` | Answer a pending request |
| GET | `/api/founder/meetings` · `/api/founder/meetings/:id` | Own meetings |

**Investor**

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/investor/profile` | Profile, funds tier, verification status |
| PATCH | `/api/investor/profile` | Planned amount, preferred deal type, typical amount (only while `draft`, except preferences) |
| POST | `/api/investor/profile/submit` | `draft → submitted` |
| GET | `/api/investor/listings?dealType=&cursor=` | Live listings feed (verified investors only) |
| GET | `/api/investor/listings/:id` | Listing summary |
| POST | `/api/investor/listings/:id/requests` | Send interest request (idempotent) |
| GET | `/api/investor/requests` | Own requests and statuses |
| GET | `/api/investor/meetings` · `/api/investor/meetings/:id` | Own meetings |

**Notifications (member)**

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/notifications?cursor=` | In-app notifications |
| POST | `/api/notifications/:id/read` · `/api/notifications/read-all` | Mark read |

**Admin (staff)**

| Method | Path | Role |
| --- | --- | --- |
| POST | `/api/admin/auth/sign-in` · `/sign-out` | Any staff |
| GET | `/api/admin/me` | Any staff |
| GET | `/api/admin/applications?status=&cursor=` · `/:id` | screening_reviewer |
| POST | `/api/admin/applications/:id/start-review` · `/schedule-interview` · `/approve` · `/reject` | screening_reviewer |
| PATCH | `/api/admin/applications/:id/checklist` · `/interview-notes` | screening_reviewer |
| GET | `/api/admin/identity-verifications` · `/:id` | screening_reviewer |
| POST | `/api/admin/identity-verifications/:id/approve` · `/reject` | screening_reviewer |
| GET | `/api/admin/investors` · `/:id` | screening_reviewer |
| POST | `/api/admin/investors/:id/approve` · `/reject` | screening_reviewer |
| GET | `/api/admin/documents/:id/view-url` | screening_reviewer (audited) |
| GET | `/api/admin/listings` · `/api/admin/requests` | any staff (read-only) |
| POST | `/api/admin/listings/:id/close` | meeting_coordinator |
| GET | `/api/admin/meetings/queue` | meeting_coordinator (accepted requests without a meeting) |
| POST | `/api/admin/requests/:id/meetings` | meeting_coordinator (schedule) |
| GET | `/api/admin/meetings` · `/:id` | meeting_coordinator |
| PATCH | `/api/admin/meetings/:id` | meeting_coordinator (reschedule before an outcome is recorded) |
| POST | `/api/admin/meetings/:id/outcome` | meeting_coordinator |
| GET · POST · PATCH | `/api/admin/staff` · `/api/admin/staff/:id` | super_admin |
| POST | `/api/admin/users/:id/change-email` · `/disable` | super_admin (account recovery) |
| GET · PATCH | `/api/admin/settings` | super_admin |
| GET | `/api/admin/audit-log?cursor=` | super_admin |
| GET | `/api/admin/usage-figures` | super_admin |

Add new routes to this table in the same change that creates them.

---

## Data and Storage

### Database (Prisma + PostgreSQL)

- **All database access goes through Prisma in API services.** No raw SQL in services. Raw SQL is allowed only in migrations, for partial unique indexes, check constraints and grants.
- **Migrations:**
  - Create with `nx run api:prisma-migrate --name <snake_case_change>` (wraps `prisma migrate dev`).
  - Never edit a migration that has been applied anywhere except your local database. Write a new one.
  - Every migration that adds a constraint described in `architecture.md` includes it in the same migration.
- **Use a transaction (`prisma.$transaction(async (tx) => …)`) for any operation that writes more than one row,** including the audit, usage and notification rows that go with a state change.
- **No N+1 queries.** Lists load related data with `include`/`select` in one query. Every list query uses `select` with only the fields its mapper needs.
- **Indexes:** every foreign key, every column used in a list filter (`status`, `created_at` for cursors), and the partial unique indexes listed in `architecture.md`.
- **Money:**
  - Stored as `BigInt` (`bigint`) whole FCFA.
  - Mappers convert to `number` with the shared `fcfaToNumber()`, which throws if the value exceeds `Number.MAX_SAFE_INTEGER`.
  - Never use floats or decimals for money, and never format money in the API.
- **Time:** `timestamptz` columns, written as UTC `Date`. Display in `Africa/Douala` time with the shared formatter.
- **Phone numbers:** stored in E.164 form. Version 1 accepts Cameroonian numbers only, validated with `^\+237[26]\d{8}$` after normalising spaces and a leading `00`.
- **Email:** stored lower-cased in a `citext` column. Never compare emails case-sensitively.
- **Soft vs hard delete:** users and staff are disabled (`disabled_at`), never deleted by app code. Documents are hard-deleted only by the clean-up and retention jobs.
- **Seed data:** `prisma/seed.ts` is for development only, uses invented names and the `example.com` domain, and refuses to run when `NODE_ENV=production`.

### Files (object storage)

- **Only `apps/api/src/documents/` talks to storage,** using `@aws-sdk/client-s3`, `@aws-sdk/s3-presigned-post` and `@aws-sdk/s3-request-presigner`.
- **Uploads go directly from the browser to storage** with a presigned POST. File bytes never pass through the API.
- **Allowed types and size limits after client compression:**

  | Kind | MIME types | Max size |
  | --- | --- | --- |
  | `id_front`, `id_back`, `selfie` | `image/jpeg`, `image/png`, `image/webp` | 2 MB |
  | `business_plan`, `registration`, `financials`, `source_of_funds` | `application/pdf`, `image/jpeg`, `image/png` | 10 MB |

- **Client compression:** images are compressed with `browser-image-compression` to a maximum of 1600 px on the long side and about 1 MB before requesting an upload URL. PDFs are not modified.
- **Object keys:** `{kind}/{uuid}`, created by the API. Never use user input, file names, names or emails in keys.
- **URL lifetimes:** presigned POST 15 minutes, staff view URL 5 minutes, owner view URL 5 minutes. Never store, log or cache a presigned URL.
- **A document is usable only when its status is `uploaded`.** The confirm step `HEAD`s the object and checks size and content type before setting it.

### Redis

- Used only for BullMQ and the rate-limit counters. No application caching in version 1.
- **Job payloads are IDs only:** `{ notificationId }`, `{ meetingId }`. Never emails, names, phones, tokens or URLs.

---

## Error Handling

- **No empty `catch` blocks.** Every `catch` either rethrows a typed error, converts the error into one, or logs it and returns a defined fallback.
- **API errors:**
  - Services throw Nest HTTP exceptions with a code, e.g. `new ConflictException('request.alreadyAnswered')`, or a domain error that the filter maps.
  - The global exception filter is the only place that builds the `{ error: { code, fields? } }` envelope.
  - Prisma `P2002` (unique violation) maps to 409 with a feature-specific code. `P2025` (record not found) maps to 404.
  - Unknown errors map to 500 with `code: "server.unexpected"`, and the original is logged.
- **Never send stack traces, Prisma messages, SQL, storage keys or internal IDs** of other users to the client.
- **Front ends:**
  - An HTTP interceptor turns `error.code` into the translation key `errors.<code>`, falling back to `errors.generic`.
  - Messages are human-readable and in the user's language.
  - 401 redirects to sign-in. 403 with `auth.emailNotVerified` redirects to `/verify-email`.
- **Connection failures are a distinct case.**
  - Offline or timeout shows "Not sent. Check your connection and try again." with a retry button. It never shows a generic error.
  - Uploads show per-file progress and one of three explicit end states: **Uploaded**, **Failed – retry**, or **Paused – waiting for connection**.
- **Logging:**
  - Use the Nest `Logger` with context set to the class name, and JSON output in production (`ConsoleLogger` with `json: true`).
  - Log message format: `[<Class>.<method>] <what happened>`, with IDs as fields.
  - **Never log** passwords, session or email tokens, cookies, presigned URLs, request bodies of `/auth/*` or `/me/*` routes, names, emails, phone numbers or document contents. Refer to people by ID.

---

## Security Practices

- `helmet()` on the API, `cookie-parser` for session cookies, and trust proxy configured for the reverse proxy (`trust proxy` stays off until hosting, Unit 37).
- **State-changing requests** (`POST`, `PUT`, `PATCH`, `DELETE`) are rejected with `403 request.originNotAllowed` if they carry an `Origin` header that is not the expected web (later also admin) origin. A request with no `Origin` is allowed (decided 2026-12-23): browsers always send it on these requests, and curl and the later app-store build do not.
- **Passwords:**
  - Hashed with `argon2.hash(password, { type: argon2.argon2id })`.
  - Minimum 10 characters, maximum 128.
  - Rejected if found in `apps/api/src/auth/data/common-passwords.txt`, a bundled top-10,000 list.
- **Tokens:**
  - Generated with `crypto.randomBytes(32).toString('base64url')`, stored as SHA-256 hex.
  - Compared with `crypto.timingSafeEqual` where comparing secrets directly.
- **Rate limits** (numbers in `architecture.md`):
  - Request limits use `@UseGuards(ThrottlerGuard)` on the route; the throttler is not a global guard. Over the limit gives `429 request.rateLimited` with `Retry-After`.
  - Failed sign-ins are counted by `SignInAttemptsService` (`429 auth.tooManyAttempts`). Its account keys hold a sha256 of the email, never the address.
  - All counters live in Redis under `vb:rl:`, through the `RATE_LIMIT_REDIS` client in `common/redis/`.
- **No secrets in the repo.** `.env` is gitignored, and `.env.example` lists every variable with placeholder values.
- **Do not show `innerHTML` or `[innerHTML]` with user content in Angular.** Angular's default escaping is relied on. Never use `bypassSecurityTrust*`.

---

## Testing

| Layer | Tool | Required coverage |
| --- | --- | --- |
| API unit | Jest | Every `assertTransition`: each allowed move passes and each illegal move throws. Every mapper has a test asserting the **exact key set** returned, so a new field fails the test until it is added on purpose. Every guard and decorator. |
| API integration (e2e) | Jest + Supertest, real PostgreSQL in Docker | Each route: success, 401, 403 (wrong level/role), 404 (someone else's record) and key 409/422 cases. Invariant tests: no contact fields in founder or investor responses, no document URLs for investors, self-request refused, reviewer-conflict refused, audit row written for document views and decisions. |
| Angular unit | Jest + Angular Testing Library | Pages: loading, empty, error and success states. Form validation messages. Pipes and formatters. |
| Shared util | Jest | `formatFcfa`, `fcfaToNumber`, phone normalisation, date formatting in both locales. |
| End-to-end | Playwright, mobile viewport 360×740, the installed Google Chrome (`channel: 'chrome'`; no browser download) | Founder onboarding to approval, investor onboarding to approval, request to accept to meeting to outcome to listing closed, language switch, upload interrupted and resumed. |

- Tests use factories in `apps/api/test/factories/`, never hand-built objects copied between tests.
- Web page tests use TestBed with the helpers in `apps/web/src/testing/` (`renderPage`, `aMember`, the HTTP helpers): real translations, real Ionic components and `HttpTestingController`.
- **`web-e2e`** starts its own API on port 3002 (test database, Redis database 2) and web app on port 4300 (`nx serve web --configuration=e2e`, proxied to 3002), so it never touches the development servers. It signs up with `@e2e.example.com` addresses and deletes their emails from Mailpit afterwards. `api:e2e` and `web-e2e` both use the test database: never run them at the same time.
- No test touches a real email provider or real storage. Use Mailpit and MinIO in Docker, or fakes.
- A bug fix includes a test that fails without the fix.

---

## Analytics Events

These are stored in the `usage_events` table through `UsageService.record(tx, name, properties)`, inside the same transaction as the action. **Properties contain IDs, enums and amounts only, never personal data.**

| Event | When it fires | Properties |
| --- | --- | --- |
| `application_submitted` | Founder submits an application (`draft → submitted`) | `applicationId`, `founderType`, `dealTypes`, `amountFcfa` |
| `application_decided` | Reviewer approves or rejects an application | `applicationId`, `decision`, `reviewerId` |
| `investor_verification_decided` | Reviewer approves or rejects an investor verification | `investorProfileId`, `decision`, `fundsTier` |
| `listing_live` | Listing created on approval | `listingId`, `dealTypes`, `amountFcfa`, `sector`, `town` |
| `interest_request_sent` | Investor creates a new request (not on an idempotent repeat) | `requestId`, `listingId` |
| `interest_request_answered` | Founder accepts or declines | `requestId`, `answer` |
| `meeting_scheduled` | Coordinator schedules a meeting | `meetingId`, `requestId`, `meetingNumber` |
| `meeting_outcome_recorded` | Coordinator records an outcome | `meetingId`, `outcome` |
| `listing_closed` | Coordinator closes a listing | `listingId`, `agreedCount` |

Adding an event means adding it here and to `project-overview.md` in the same change.

---

## Environment Variables

The API reads these only through `AppConfig`. The front ends have **no secrets**: their `environment.ts` holds only `apiBasePath: '/api'` and build flags.

| Variable | Used in | Notes |
| --- | --- | --- |
| `NODE_ENV` | api | `development` \| `test` \| `production` |
| `PORT` | api | HTTP port. Locally `3001`; the web dev server proxies `/api` to it. |
| `LOG_LEVEL` | api | `debug` \| `log` \| `warn` \| `error` |
| `DATABASE_URL` | api, prisma | PostgreSQL connection string. Locally `postgresql://venturebridge:venturebridge@localhost:5433/venturebridge?schema=public` (Docker). |
| `TEST_DATABASE_URL` | api and web e2e tests only | Optional. Defaults to the `venturebridge_test` database in Docker. Not read by `AppConfig`. |
| `TEST_REDIS_URL` | api e2e tests only | Optional. Defaults to `redis://localhost:6379/1`, so tests never share the development queue. |
| `TEST_E2E_REDIS_URL` | web e2e tests only | Optional. Defaults to `redis://localhost:6379/2`; the run empties this database first. |
| `MAILPIT_API_URL` | api and web e2e tests only | Optional. Defaults to `http://localhost:8025`. |
| `REDIS_URL` | api (BullMQ, throttler) | Locally `redis://localhost:6379/0` (Docker). |
| `WEB_APP_ORIGIN` | api (Origin check, email links) | e.g. `https://app.<domain>`. Scheme and host only, no trailing slash (validated). Locally `http://localhost:4200`. |
| `ADMIN_APP_ORIGIN` | api (Origin check) | e.g. `https://admin.<domain>` |
| `S3_ENDPOINT` | api/documents | MinIO URL locally |
| `S3_REGION` | api/documents | |
| `S3_ACCESS_KEY_ID` | api/documents | Secret |
| `S3_SECRET_ACCESS_KEY` | api/documents | Secret |
| `S3_FORCE_PATH_STYLE` | api/documents | `true` for MinIO |
| `S3_BUCKET_IDENTITY` | api/documents | `vb-identity` |
| `S3_BUCKET_APPLICATIONS` | api/documents | `vb-applications` |
| `S3_BUCKET_FUNDS` | api/documents | `vb-funds` |
| `EMAIL_TRANSPORT` | api/notifications | `smtp` (dev, Mailpit) or the chosen provider's name. Only `smtp` is accepted until a provider is chosen. |
| `EMAIL_FROM` | api/notifications | e.g. `VentureBridge Global <no-reply@<domain>>` |
| `SMTP_HOST`, `SMTP_PORT` | api/notifications | Dev only |
| `EMAIL_PROVIDER_API_KEY` | api/notifications | Secret. Production only, once a provider is chosen. |

A new variable is added to this table, to `.env.example` and to the `AppConfig` validation in the same change.

---

## Comments and Documentation

- **No comments that restate the code.** Comments explain *why*: a legal reason, a weak-network workaround, or a non-obvious invariant.
- **Every rule taken from the spec or a decision gets a one-line reference,** e.g. `// Spec §05: founder never sees investor identity before the meeting.`
- **Write `TODO(open-decision): <name>` exactly where a pending decision blocks behaviour,** e.g. request expiry. No other TODO formats.
- **Public service methods get a one-line JSDoc only if the name does not say everything.** Example: what it returns when already in the target state.

---

## Git and Commits

- Branches: `feat/<short-name>`, `fix/<short-name>`, `chore/<short-name>`, created from `main`.
- **Commits use Conventional Commits with the Nx project as scope:** `feat(api): accept and decline interest requests`, `fix(web): resume interrupted ID upload`.
- **One feature from `build-plan.md` per pull request or merge,** with `progress-tracker.md` updated in the same change.
- **Never commit:** `.env`, real ID or financial documents, production data dumps, or generated Prisma client output.

---

## Dependencies

Approved packages. **Do not install anything else without adding it here first, with its purpose.**

**Workspace and tooling:**

- `nx`, `@nx/angular`, `@nx/nest`, `@nx/js`, `@nx/eslint`, `@nx/jest`, `@nx/playwright`: monorepo tooling
- `typescript`, `eslint`, `typescript-eslint`, `@angular-eslint/*`, `prettier`: language and linting
- `stylelint`, `stylelint-config-standard-scss`: SCSS linting, including `color-no-hex` outside `_tokens.scss`
- `jest`, `ts-jest`, `@testing-library/angular`, `supertest`, `@types/supertest`, `@playwright/test`: testing
- Added by the `@nx/nest` generator (tooling only, Unit 02): `@nx/node`, `@nx/webpack`, `@nestjs/schematics`, `webpack-cli`
- Added by the Nx 24 generators (tooling only, Unit 01): `@nx/web`, `@nx/eslint-plugin`, `@eslint/js`, `angular-eslint`, `@typescript-eslint/utils`, `eslint-config-prettier`, `jest-preset-angular`, `jest-environment-jsdom`, `jest-environment-node`, `jest-util`, `@types/jest`, `@types/node`, `ts-node`, `@swc-node/register`, `@swc/core`, `@swc/helpers`, `@angular/build`, `@angular/cli`, `@angular/compiler-cli`, `@angular/language-service`, `@angular-devkit/core`, `@angular-devkit/schematics`, `@schematics/angular`, `tslib`

**Front ends:**

- `@angular/*` (core, common, router, forms, platform-browser, animations, cdk): framework
- `@ionic/angular`, `ionicons`: web app UI components and icons (web only)
- `@jsverse/transloco`: French and English translations
- `rxjs`: HTTP streams
- `zone.js`: change detection (a peer dependency of `@ionic/angular` 9)
- `browser-image-compression`: shrink photos before upload (web only)
- `@fontsource-variable/fraunces`, `@fontsource-variable/plus-jakarta-sans`: self-hosted brand fonts, so there is no Google Fonts request

**API:**

- `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, `@nestjs/testing`, `reflect-metadata`: framework. **Kept on NestJS 11:** NestJS 12 is ESM-only, and Jest can only load it on Node 24.9 or newer (this project runs Node 22).
- `@nestjs/config`: environment loading for `AppConfig`
- `@nestjs/bullmq` (kept on 11.x: 12.x is ESM-only, like NestJS 12), `bullmq`: queues and jobs
- `ioredis`: the Redis client BullMQ 6 needs installed alongside it. Imported only in `src/common/redis/` (the rate-limit client) and the e2e helpers; BullMQ builds its own connections from `AppConfig.redisConnection`.
- `@nestjs/schedule`: repeatable job scheduling
- `@nestjs/throttler` (6.x), `@nest-lab/throttler-storage-redis`: request limits with Redis storage. The storage is given the `RATE_LIMIT_REDIS` client.
- `prisma`, `@prisma/client`: ORM and migrations, pinned to the same exact version (7.10.1)
- `@prisma/adapter-pg`, `pg`, `@types/pg`: the PostgreSQL driver adapter Prisma 7 requires
- `argon2`: password hashing
- `class-validator`, `class-transformer`: DTO validation
- `@aws-sdk/client-s3`, `@aws-sdk/s3-presigned-post`, `@aws-sdk/s3-request-presigner`: object storage
- `helmet`, `cookie-parser`: HTTP security headers and cookies
- `nodemailer`: SMTP transport for local email (Mailpit). It ships its own types, so there is no `@types/nodemailer`.

**Not allowed:**

- Any payment SDK (Stripe, PayPal, mobile-money SDKs, and the like).
- Third-party analytics or tracking scripts.
- UI kits other than Ionic and Angular CDK. No Angular Material, PrimeNG or Bootstrap.
- Tailwind or any other utility or CSS framework. Styling is SCSS with the CSS-variable tokens in `ui-context.md`.
- Any icon set other than Ionicons.
- `moment` (use `Intl` and the shared formatters).
- `lodash` (use native methods).
