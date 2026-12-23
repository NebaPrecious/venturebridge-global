# Unit 02: Member Sign-up (API)

## Goal

Create the NestJS API (`apps/api`) with PostgreSQL in Docker, Prisma, typed configuration, global validation, the `{ data }` / `{ error }` envelope, and `POST /api/auth/sign-up`. It creates a founder or investor account and returns `201` with the new member. A duplicate email returns `409 auth.emailTaken`, and a weak password returns `400` with field errors.

Boundary: **API**, plus the shared types it introduces (`libs/shared/types`), one phone helper in `libs/shared/util`, and the PostgreSQL Docker service. There is no web screen in this unit (sign-up screens are Unit 05), and no email, session, Redis or rate limit (Units 03–04).

## Decisions for this unit (user, 2026-12-23)

| Question | Answer |
| --- | --- |
| One person as both founder and investor | **One sign-in, both roles.** One `users` row per email. Sign-up creates the profile for the role picked. Adding the other role later (from Profile) is a future unit, not this one. The email is unique across the platform, so signing up again with the same email returns `409 auth.emailTaken` whatever the role. |
| Database for development and tests | **Docker.** `docker compose up -d postgres` runs PostgreSQL 16. The user installs Docker (`docker.io`, `docker-compose-v2`). |
| Common-password list | Download SecLists `10k-most-common.txt` (MIT) into `apps/api/src/auth/data/common-passwords.txt` and commit it. |

## Design

### Request: `POST /api/auth/sign-up`

`@Public()` does not exist yet (the session guard arrives in Unit 04), so the route is simply open.

```jsonc
{
  "role": "founder",            // "founder" | "investor"
  "fullName": "Ngono Marie Claire", // as written on the ID card
  "email": "Marie@Example.com",
  "phone": "00237 6 99 12 34 56",
  "password": "a long passphrase",
  "locale": "fr"                 // "fr" | "en": language for the UI and emails
}
```

| Field | Rules, in order | Stored as |
| --- | --- | --- |
| `role` | Required, one of `founder`, `investor`. | Not stored on `users`. Decides which profile row is created. |
| `fullName` | Required string. Trimmed and inner whitespace collapsed to one space. 2–120 characters after trimming. | `users.full_name` |
| `email` | Required string. Trimmed and lower-cased. Valid email (`class-validator` `isEmail`), at most 254 characters. | `users.email` (`citext`, unique) |
| `phone` | Required string. Normalised with `normaliseCameroonPhone()`: spaces removed, a leading `00` replaced with `+`. The result must match `^\+237[26]\d{8}$` (code-standards.md → Data and Storage). | `users.phone`, E.164 |
| `password` | Required string. 10–128 characters. Not in the common-password list (case-insensitive). Never trimmed, logged or returned. | `users.password_hash`: argon2id |
| `locale` | Required, one of `fr`, `en`. | `users.locale` |
| anything else | Refused (`forbidNonWhitelisted`). | — |

### Responses

**201 Created**: the member, built field by field by `toMemberView()`:

```json
{
  "data": {
    "id": "6f0c…",
    "email": "marie@example.com",
    "fullName": "Ngono Marie Claire",
    "phone": "+237699123456",
    "locale": "fr",
    "emailVerified": false,
    "roles": ["founder"]
  }
}
```

`roles` is derived from which profile rows exist (`founder` first, then `investor`). No password hash, no timestamps, no internal fields.

**400 `validation.failed`**: one or more fields failed. `fields` maps each field to a list of short codes, with no duplicates:

```json
{ "error": { "code": "validation.failed", "fields": { "password": ["tooShort"], "phone": ["invalid"] } } }
```

| Field code | When |
| --- | --- |
| `required` | Missing, `null` or empty after trimming |
| `invalid` | Wrong type, not one of the allowed values, bad email or phone format |
| `tooShort` / `tooLong` | Outside the length limits |
| `common` | Password is in the common-password list |
| `notAllowed` | A field that is not part of the request |

**409 `auth.emailTaken`**: an account already uses this email, compared case-insensitively. This includes a race where two requests arrive together: the database unique index raises `P2002`, which the filter maps to the same `409`.

**Other errors**, all built only by the global exception filter:

| Situation | Status | `code` |
| --- | --- | --- |
| Body is not valid JSON | 400 | `request.invalid` |
| Unknown route | 404 | `resource.notFound` |
| Any `HttpException` thrown with a dotted code (e.g. `new ConflictException('auth.emailTaken')`) | its status | that code |
| Any other `HttpException` | its status | `request.invalid` (4xx) or `server.unexpected` (5xx) |
| Anything else (bugs, database down) | 500 | `server.unexpected`, original error logged, no detail sent |

### Data (Prisma schema, this unit only)

Only what this unit uses. Each other column in `architecture.md` arrives with the unit that first uses it.

- **`users`**: `id` (uuid, default `gen_random_uuid()`), `email` (`citext`, unique), `email_verified_at` (timestamptz, null), `password_hash` (text), `full_name` (text), `phone` (text), `locale` (enum `locale`: `fr`, `en`), `disabled_at` (timestamptz, null), `created_at`, `updated_at`.
- **`founder_profiles`**: `id`, `user_id` (uuid, unique, FK → `users`, `ON DELETE RESTRICT`), `created_at`, `updated_at`.
- **`investor_profiles`**: `id`, `user_id` (uuid, unique, FK → `users`, `ON DELETE RESTRICT`), `created_at`, `updated_at`.
- Column names are `snake_case` via `@map`; model fields are `camelCase`. Tables use `@@map`.
- The first migration runs `CREATE EXTENSION IF NOT EXISTS citext;` (raw SQL at the top of the migration).

**Schema notes for later units** (not built now, and `architecture.md` gets a short note):

- `users.identity_id` arrives with `identities` (Unit 08).
- `founder_profiles.founder_type` arrives with the application (Units 21–22), **nullable** until the founder picks individual or company on Apply. `architecture.md` lists it as required, but nobody chooses it at sign-up.
- `investor_profiles` money, tier, preference and verification columns arrive in Unit 17, with `verification_status` defaulting to `draft`.

## Implementation

### 1. Docker (`docker-compose.yml`, repository root)

- One service now: `postgres`.
  - Image `postgres:16-alpine`, container name `vb-postgres`.
  - Port **`5433:5432`**: the machine already runs its own PostgreSQL on 5432.
  - Environment: `POSTGRES_USER=venturebridge`, `POSTGRES_PASSWORD=venturebridge`, `POSTGRES_DB=venturebridge`. These are local development values only, never used anywhere else.
  - Named volume `vb-postgres-data`.
  - Healthcheck `pg_isready -U venturebridge` every 5 s.
  - `docker/postgres/init/01-create-test-database.sql` (mounted to `/docker-entrypoint-initdb.d`) creates the `venturebridge_test` database for e2e tests.
- Redis, MinIO and Mailpit are **not** added. They arrive in Units 03 and 12.

### 2. `apps/api` (NestJS)

- Generate with `@nx/nest:application` (`--directory=apps/api --name=api --tags=type:app,scope:api --unitTestRunner=jest --e2eTestRunner=none --linter=eslint`). Remove the generated sample controller and service.
- `apps/api/tsconfig.app.json` enables `emitDecoratorMetadata` and `experimentalDecorators` (needed by NestJS and class-validator). The strict flags from `tsconfig.base.json` stay on.
- **`main.ts`:**
  - `NestFactory.create(AppModule, { bufferLogs: true })`.
  - Logger: `ConsoleLogger` with `json: true` when `NODE_ENV=production`, and log levels from `LOG_LEVEL`.
  - `app.setGlobalPrefix('api')`.
  - `app.useGlobalPipes(createValidationPipe())`.
  - `app.useGlobalFilters(new ApiExceptionFilter(...))`.
  - `app.enableShutdownHooks()`.
  - Listen on `AppConfig.port`, logging `[Bootstrap] API listening on port <port>` (no other details).
- `createValidationPipe()` and `ApiExceptionFilter` live in `src/common/http/` so the e2e tests apply the exact same setup through one `configureApp(app)` function, which `main.ts` also uses.
- Folder layout:

```
apps/api/
├── prisma/
│   ├── schema.prisma
│   └── migrations/<timestamp>_member_sign_up/migration.sql
├── prisma.config.ts
├── http/auth.http                       # Hand-run requests for the visible result
├── jest.e2e.config.cts
├── test/
│   ├── setup-e2e.ts                     # Points DATABASE_URL at venturebridge_test, migrates once
│   ├── factories/sign-up.factory.ts     # validSignUp(overrides) with invented data, example.com
│   └── auth-sign-up.e2e-spec.ts
└── src/
    ├── main.ts
    ├── app.module.ts
    ├── configure-app.ts                 # prefix, pipe, filter: shared by main.ts and e2e
    ├── config/app-config.ts             # AppConfig + validateEnv()
    ├── prisma/prisma.service.ts, prisma.module.ts
    ├── common/http/api-exception.filter.ts, validation.ts, envelope.ts
    └── auth/
        ├── auth.module.ts
        ├── auth.controller.ts           # POST /api/auth/sign-up
        ├── auth.service.ts              # signUp()
        ├── auth.mapper.ts               # toMemberView()
        ├── password-policy.ts           # isCommonPassword(), hashPassword()
        ├── dto/sign-up.dto.ts
        └── data/common-passwords.txt
```

### 3. Configuration (`src/config/app-config.ts`)

- `ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env'], validate: validateEnv })` in `AppModule`.
- `validateEnv(raw)` turns the variables into an `EnvironmentVariables` class with `class-transformer` and checks it with `class-validator` `validateSync`. If anything is missing or invalid, it throws one error that lists the variable names only (never values), and the app does not start.
- Variables in this unit:

  | Variable | Rule | Example (`.env.example`) |
  | --- | --- | --- |
  | `NODE_ENV` | `development` \| `test` \| `production` | `development` |
  | `PORT` | integer 1–65535 | `3000` |
  | `LOG_LEVEL` | `debug` \| `log` \| `warn` \| `error` | `log` |
  | `DATABASE_URL` | starts with `postgresql://` | `postgresql://venturebridge:venturebridge@localhost:5433/venturebridge?schema=public` |

- `AppConfig` is an injectable class with typed readonly getters (`nodeEnv`, `port`, `logLevel`, `databaseUrl`) that read from `ConfigService`. `process.env` appears only in `src/config/` and `prisma.config.ts`.
- Root `.env.example` with the four variables above. `.env` stays gitignored. The other variables in `code-standards.md` are added by the units that use them.

### 4. Prisma

- Packages pinned to **7.10.1**: `prisma` (dev), `@prisma/client`, `@prisma/adapter-pg`, plus `pg`. Prisma 7 has no built-in engine, so the Postgres driver adapter is required.
- `apps/api/prisma.config.ts` sets the schema path, the migrations path and the datasource URL from `DATABASE_URL`.
- `schema.prisma`:
  - The generator is `prisma-client`, with output `../src/generated/prisma` and CommonJS module format.
  - The generated folder is gitignored and regenerated by the `prisma-generate` target, which `build`, `serve`, `test`, `e2e` and `lint` depend on.
- `PrismaService` extends the generated `PrismaClient`, constructed with `new PrismaPg({ connectionString: config.databaseUrl })`. It connects in `onModuleInit` and disconnects in `onModuleDestroy`. `PrismaModule` is global and exports only `PrismaService`.
- Nx targets on `api` (all `nx:run-commands`, run from `apps/api`):
  - `prisma-generate` → `prisma generate`
  - `prisma-migrate` → `prisma migrate dev` (pass `--name`)
  - `prisma-deploy` → `prisma migrate deploy`
- The migration for this unit is named `member_sign_up`.

### 5. Shared types (`libs/shared/types`, new)

- Generate with `@nx/js:library` (`--directory=libs/shared/types --name=shared-types --bundler=none --unitTestRunner=jest --tags=type:shared,scope:shared --importPath=@vb/shared-types`).
- Contents:
  - `MEMBER_ROLES = ['founder', 'investor'] as const` and `MemberRole`.
  - `Locale`, re-exported from `AppLanguage` in `@vb/shared-util`, with `LOCALES = APP_LANGUAGES`.
  - `FIELD_ERROR_CODES = ['required', 'invalid', 'tooShort', 'tooLong', 'common', 'notAllowed'] as const` and `FieldErrorCode`.
  - `interface SignUpRequest { role; fullName; email; phone; password; locale }`.
  - `interface MemberView { id; email; fullName; phone; locale; emailVerified: boolean; roles: MemberRole[] }`.
  - `interface ApiData<T> { data: T }`.
  - `interface ApiErrorBody { error: { code: string; fields?: Partial<Record<string, FieldErrorCode[]>> } }`.
- `SignUpDto` in the API `implements SignUpRequest`, so the shared shape and the validated shape cannot drift.

### 6. Phone helper (`libs/shared/util`)

- `normaliseCameroonPhone(input: string): string | null`:
  - Removes all whitespace.
  - Turns a leading `00` into `+`.
  - Returns the result if it matches `^\+237[26]\d{8}$`, otherwise `null`.
- Tests:
  - `'+237 699 12 34 56'` → `'+237699123456'`
  - `'00237699123456'` → `'+237699123456'`
  - `'+237222123456'` (landline) → kept
  - `'699123456'` (no country code) → `null`
  - `'+237599123456'` → `null`
  - `'+33612345678'` → `null`
- The web app will reuse it in Unit 05.

### 7. Validation (`src/common/http/validation.ts`)

- `createValidationPipe()` returns `new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, stopAtFirstError: false, exceptionFactory })`.
- `exceptionFactory(errors)` builds `fields` from the `ValidationError` tree. Each constraint name is mapped to a `FieldErrorCode`:

  | Constraint name | Code |
  | --- | --- |
  | `isDefined`, `isNotEmpty` | `required` |
  | `minLength` | `tooShort` |
  | `maxLength` | `tooLong` |
  | `notCommonPassword` | `common` |
  | `whitelistValidation` | `notAllowed` |
  | anything else | `invalid` |

  - If a field has `required`, only `required` is reported for it.
  - The factory throws `BadRequestException({ code: 'validation.failed', fields })`.
- `SignUpDto` uses `@Transform` for trimming, lower-casing and phone normalisation, before validation:
  - A phone that `normaliseCameroonPhone` rejects is kept as typed, so `@Matches` fails with `invalid`.
  - An empty string becomes `undefined`, so `required` applies.
- `@IsNotCommonPassword()` is a custom `class-validator` decorator, named `notCommonPassword`, that calls `isCommonPassword()`.

### 8. Password policy (`src/auth/password-policy.ts`)

- `common-passwords.txt` is read **once** when the module loads into a `Set` of lower-cased, trimmed, non-empty lines.
  - The file sits next to the source in development and tests, and is copied into `dist` as a build asset (`assets` option of the API build target).
  - The path is resolved from `__dirname` with a fallback to `src/auth/data`.
- `isCommonPassword(pw)` returns `set.has(pw.toLowerCase())`.
- `hashPassword(pw)` returns `argon2.hash(pw, { type: argon2.argon2id })`, using the library defaults for memory and time cost.

### 9. Sign-up (`src/auth/`)

- **`AuthController`**: `@Controller('auth')`, `@Post('sign-up')`, `@HttpCode(201)`. It calls `authService.signUp(dto)` and returns `{ data: view }`. There is no other logic in the controller.
- **`AuthService.signUp(input: SignUpRequest): Promise<MemberView>`:**
  1. `findUnique({ where: { email } })`. If a user exists, throw `ConflictException('auth.emailTaken')`.
  2. `hashPassword(password)`.
  3. Create the user with a **nested** create of the profile for `role` (`founderProfile: { create: {} }` or `investorProfile: { create: {} }`). It is one Prisma call, which runs as one transaction. `select` only the fields `toMemberView` needs, plus `founderProfile { id }` and `investorProfile { id }`.
  4. Catch a Prisma `P2002` on `email` and throw `ConflictException('auth.emailTaken')`, to handle the race.
  5. Return `toMemberView(user)`.
  6. Log `[AuthService.signUp] member created` with `{ userId, role }` only.
- **`toMemberView(user)`** builds the object field by field. `emailVerified` is `emailVerifiedAt !== null`. `roles` comes from the profiles.

### 10. Exception filter (`src/common/http/api-exception.filter.ts`)

- `@Catch()` all errors.
- It is the only place that builds `{ error: { code, fields? } }` (code-standards.md → Error Handling).
- Rules are as in the *Other errors* table:
  - The `validation.failed` body passes through.
  - Prisma `P2002` without a feature mapping becomes `409 conflict.duplicate`.
  - Prisma `P2025` becomes `404 resource.notFound`.
- 5xx errors are logged with `Logger.error('[ApiExceptionFilter] unexpected error', stack)`. Request bodies are never logged.

### 11. Tests

- **Unit (Jest), `nx test api`:**
  - `toMemberView` returns exactly the keys `id, email, fullName, phone, locale, emailVerified, roles` (the key-set test).
  - `exceptionFactory` maps each constraint to its code, dedupes, and reports only `required` when a field is missing.
  - `isCommonPassword`: `'password123'` → true, `'PASSWORD123'` → true, and a random 16-character string → false. The list has at least 9,000 entries.
  - `validateEnv`: a missing `DATABASE_URL` throws an error naming it, and that error never contains a value.
  - `ApiExceptionFilter`: a dotted-code `ConflictException`, a plain `NotFoundException`, `P2002`, and an unknown `Error` each produce the right status and body.
- **E2E (Jest + Supertest, real PostgreSQL in Docker), `nx run api:e2e`:**
  - `test/setup-e2e.ts`:
    - Sets `DATABASE_URL` to the `venturebridge_test` database (or `TEST_DATABASE_URL` if set).
    - Runs `prisma migrate deploy` once.
  - Every test starts by truncating `investor_profiles, founder_profiles, users`.
  - The app is built with `Test.createTestingModule({ imports: [AppModule] })` and `configureApp(app)`.
  - Cases:
    1. A founder signs up and gets `201`, the body matches the `MemberView` shape, and `roles = ['founder']`. The database has one `users` row with `password_hash` starting `$argon2id$` and one `founder_profiles` row, and no `investor_profiles` row.
    2. An investor signs up and gets `201` with `roles = ['investor']`.
    3. Email and phone are normalised: `'  Marie@Example.COM '` is stored as `marie@example.com`, and `'00237 6 99 12 34 56'` as `+237699123456`.
    4. A duplicate email gets `409 auth.emailTaken`, including a different case (`MARIE@example.com`) and the other role. Only one user row exists.
    5. Two sign-ups with the same email sent at once (`Promise.all`) give one `201` and one `409`.
    6. A short password gets `400` with `fields.password = ['tooShort']`.
    7. A common password (`'password1234'`) gets `400` with `['common']`.
    8. A missing role, a bad email, a foreign phone and `locale: 'de'` each get `400` with the right field codes.
    9. An extra field (`isAdmin: true`) gets `400` with `fields.isAdmin = ['notAllowed']`.
    10. Malformed JSON gets `400 request.invalid`.
    11. An unknown route gets `404 resource.notFound`.
    12. The response never contains `password`, `passwordHash` or `password_hash` (checked on the raw JSON text).
- Factories: `test/factories/sign-up.factory.ts` provides `validSignUp(overrides?)` with invented data, emails `@example.com`, and phone `+2376000000NN`.

### 12. Hand-run check (`apps/api/http/auth.http`)

Requests for: founder sign-up, investor sign-up, the duplicate email, a weak password, a common password, and an extra field. They are run with `curl` against `nx serve api` for the visible result.

### 13. Context files to update in this unit

- `architecture.md`:
  - **Decisions**: one sign-in, both roles.
  - Remove that item from Open Decisions.
  - Add the schema notes (`founder_type` nullable until Apply, columns arriving just in time).
  - Docker Postgres on host port 5433.
- `code-standards.md` → Dependencies: add `@prisma/adapter-pg` and `pg` (required by Prisma 7), and `@nestjs/platform-express` is already listed. Environment variables: mark the four used now.
- `progress-tracker.md`: In Progress, then Completed. Move the sign-in question to Architecture Decisions. Add a session note.

## Dependencies

- `@nx/nest`: generates and builds the NestJS app
- `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`: framework
- `@nestjs/config`: `.env` loading behind `AppConfig`
- `class-validator`, `class-transformer`: DTO and environment validation
- `prisma`, `@prisma/client` (7.10.1): schema, migrations, typed client
- `@prisma/adapter-pg`, `pg` (7.10.1 / current): the Postgres driver adapter Prisma 7 requires
- `argon2`: argon2id password hashing
- `supertest`, `@types/supertest`: e2e HTTP tests
- `@nestjs/testing`: e2e app bootstrapping
- Docker: `postgres:16-alpine`

**Not in this unit:** Redis, BullMQ, Mailpit, `nodemailer`, `cookie-parser`, `helmet`, `@nestjs/throttler`, sessions, the `Origin` check, any web screen.

## Verify when done

- [ ] `docker compose up -d postgres` gives a healthy `vb-postgres` on port 5433, and both `venturebridge` and `venturebridge_test` exist.
- [ ] `npx nx run api:prisma-migrate --name member_sign_up` created the migration. The `citext` extension exists and the three tables match the Data section.
- [ ] `npx nx run-many -t lint stylelint test build` passes with zero warnings, including the new `api` and `shared-types` projects.
- [ ] `npx nx run api:e2e` passes all 12 cases.
- [ ] `npx prettier --check .` passes.
- [ ] No TypeScript errors, and no `any`, `enum`, `!` or default exports in new code. `process.env` appears only in `src/config/`, `prisma.config.ts` and the e2e setup.
- [ ] With `nx serve api` running, `curl`:
  - [ ] Founder sign-up returns `201` and the `MemberView` body.
  - [ ] Repeating it returns `409 {"error":{"code":"auth.emailTaken"}}`.
  - [ ] `"password":"short"` returns `400` with `fields.password: ["tooShort"]`.
- [ ] The API log shows no email, name, phone or password, only `userId` and `role`.
- [ ] `.env` is not committed, and `.env.example` lists the four variables.
- [ ] The context files are updated as in section 13. One commit, `feat(api): member sign-up (unit 02)`, pushed to `origin/main`.

## As built (2026-12-23)

| Spec said | Built | Why |
| --- | --- | --- |
| NestJS (latest) | **NestJS 11** (`@nestjs/*` ^11.2) | NestJS 12 is ESM-only, and Jest loads it only on Node 24.9+. This machine runs Node 22. |
| Prisma 7.10.1 | As specified, pinned exactly for `prisma`, `@prisma/client`, `@prisma/adapter-pg` | Prisma 8.0.1 (CLI) has no matching client release yet. |
| `e2e` target with the Jest executor | `nx:run-commands` running `jest --config jest.e2e.config.cts --runInBand` | Nx 24's `@nx/jest` has no executors; the inferred `test` target is also a plain command. |
| `test/setup-e2e.ts` runs the migration | Split in two: `test/global-setup-e2e.ts` runs `prisma migrate deploy` once, `test/setup-e2e.ts` sets the environment for each test file | Migrating once per run, not per file. |
| — | `AppConfigModule` (`src/config/config.module.ts`), global, provides `AppConfig` | Keeps `ConfigModule.forRoot` and `AppConfig` together. |
| — | `src/auth/data/README.md` records the list's source and MIT licence | Attribution. |
| — | `apps/api/eslint.config.mjs` ignores `src/generated/**` and turns off `no-unsafe-class-instance-assignment` | NestJS declares its option types as classes, so every plain options object was flagged. |
| — | `apps/api/tsconfig.spec.json` enables decorator metadata and includes `test/**` | Without it, Jest-compiled classes have no constructor metadata and Nest cannot inject. |
| E2E case 6 uses `"short"` | Uses `"Zq9-xv"` | `short` is itself on the common-password list, so the API correctly returns `["common", "tooShort"]`. |
| E2E case 7 uses `"password1234"` | Uses `"Qwertyuiop"` | `password1234` is not on the list (see Known Issues: only 51 list entries are 10+ characters). |

**Results**

- `docker compose up -d postgres`: `vb-postgres` healthy on 5433, `venturebridge` and `venturebridge_test` exist.
- Migration `20261223165312_member_sign_up` applied; `citext` installed; tables match the Data section.
- `nx run-many -t lint stylelint test build`: passes for 6 projects (73 unit tests; the only warning is the existing web bundle budget).
- `nx run api:e2e`: 12 of 12 pass against Docker PostgreSQL.
- `prettier --check .`: passes.
- `curl` against `nx serve api`: founder `201`, repeat with upper-case email `409 auth.emailTaken`, `"password":"short"` `400` with `["common","tooShort"]`, investor `201`. The log has only `userId` and `role`; a search for the emails, name, phone and password found nothing.
- Default exports exist only where tools require them (`prisma.config.ts`, Jest `globalSetup`). `process.env` appears only in `src/config/` (via `ConfigModule`), `prisma.config.ts` and the e2e setup.
