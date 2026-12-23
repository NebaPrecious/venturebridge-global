<!-- Build plan: the whole VentureBridge Global v1 build broken into units, in build order. Follows spec Section 12 (Foundations → Onboarding and verification → Applications and screening → Listings and interest requests → Meetings and closing). -->

# Build Plan

## How This Plan Is Cut

The units follow five rules:

1. **Each unit produces one visible result:** something you can see or check yourself. That is one of:
   - a screen in the browser
   - an HTTP response from a request (`.http` file or `curl`)
   - an email arriving in Mailpit
   - a file appearing in the MinIO console
   - a row appearing in an admin screen
2. **Each unit stays inside one system boundary:**

   | Boundary | Includes |
   | --- | --- |
   | **Web** | `apps/web`, plus the `libs/ui` components and `libs/shared/i18n` strings it introduces |
   | **Admin** | `apps/admin`, plus the `libs/ui` components and i18n strings it introduces |
   | **API** | `apps/api`, its Prisma schema and migrations, its jobs, the `libs/shared/types` it introduces, and the Docker services it needs |
   | **Infrastructure** | Hosting, reverse proxy, deployment configuration and secrets (only in the final unit) |

   The root workspace setup is part of the first unit that needs it.
3. **Dependencies arrive just in time.** A package, table or Docker service appears in the first unit that uses it, never earlier. Each unit's **Introduces** line lists what is new.
4. **Work that is always done together is one unit.** A migration, the service that uses it, its endpoint and its tests are one API unit. A screen and its wiring to the API are one web or admin unit. There are no mock-data-only phases, because the API for each screen is built in the unit before it.
5. **Work with no visible result of its own is merged into the next unit.** Examples: workspace setup goes into the first screen, the Prisma setup into the first endpoint, the audit-log table into the first audited action.

**Before each unit:**

- Every unit listed under **Needs first** is complete.
- Every item under **Decisions needed** has been answered by the user (see `progress-tracker.md` → Open Questions).
- Follow `ai-workflow-rules.md`. Each unit ends with the Section 7 verification checklist.

**Tests are part of every unit,** not a separate phase. API units include Jest unit tests and Supertest e2e tests. Web and admin units include component tests and extend the Playwright suite from Unit 05 onward.

---

## Phase 1 — Foundations

### 01 · Workspace and Welcome screen
- **Boundary:** Web
- **Builds:**
  - The Nx workspace (`apps/web`, `libs/ui`, `libs/shared/i18n`, `libs/shared/util`) with TypeScript strict, ESLint (with module-boundary tags), Prettier and stylelint.
  - The full token set from `ui-context.md` in `libs/ui/src/styles/_tokens.scss`, mapped onto Ionic, with self-hosted fonts.
  - `ThemeService`, following the system light or dark setting.
  - Transloco with `fr` and `en`.
  - The navy **Welcome** screen: logo, "VentureBridge Global", tagline, "Create an account" and "Sign in" buttons (not wired yet), and a working **EN | FR** switch.
- **Visible result:** the Welcome screen at 360 px in light and dark, switching between French and English.
- **Needs first:** nothing.
- **Introduces:** `nx`, `@nx/angular`, Angular, `@ionic/angular`, `ionicons`, `@jsverse/transloco`, `@fontsource-variable/fraunces`, `@fontsource-variable/plus-jakarta-sans`, `stylelint`, `jest`, `libs/ui` token test.
- **Decisions needed:** none.

### 02 · Member sign-up (API)
- **Boundary:** API
- **Builds:**
  - The NestJS app with typed `AppConfig`, the global `ValidationPipe`, the global exception filter and the `{ data }` / `{ error }` response envelope.
  - PostgreSQL in `docker-compose.yml` and Prisma.
  - Tables: `users`, `founder_profiles`, `investor_profiles`.
  - `POST /api/auth/sign-up`, with role, name as on the ID card, Cameroonian phone, password rules (min 10 characters, common-password list, argon2id) and locale.
  - `libs/shared/types` for the shared enums and request types.
- **Visible result:** `POST /api/auth/sign-up` returns `201` with the new member. A duplicate email returns `409 auth.emailTaken`. A weak password returns `400` with field errors.
- **Needs first:** 01.
- **Introduces:** `@nx/nest`, NestJS, `@nestjs/config`, `class-validator`, `class-transformer`, `prisma`, `@prisma/client`, `argon2`, PostgreSQL container, `.env.example`, Supertest.
- **Decisions needed:** **whether one person's founder and investor accounts share one sign-in or use two.** This changes the sign-up request and the `users` ↔ profile relationship.

### 03 · Email confirmation (API)
- **Boundary:** API
- **Builds:**
  - The `email_tokens` table.
  - `EmailProvider` with an SMTP transport to Mailpit.
  - A BullMQ `email` queue on Redis with the `send-auth-email` job.
  - Bilingual confirmation email templates.
  - `POST /api/auth/verify-email` and `/verify-email/resend`. Sign-up now sends the confirmation email.
- **Visible result:** a confirmation email in Mailpit, in the member's language. Opening the token through the API sets `email_verified_at`. A used or expired token returns `409`/`410`.
- **Needs first:** 02.
- **Introduces:** Redis and Mailpit containers, `bullmq`, `@nestjs/bullmq`, `nodemailer`.
- **Decisions needed:** none.

### 04 · Sign-in and sessions (API)
- **Boundary:** API
- **Builds:**
  - The `sessions` table.
  - `POST /api/auth/sign-in`, `/sign-out` and `/sign-out-everywhere`.
  - The `__Host-vb_session` cookie, and the global `SessionGuard` with `@Public()`.
  - `GET /api/me` with access levels.
  - The `RequireEmailVerified` guard, the `Origin` check on writes, and `@nestjs/throttler` on Redis (5 failures per account per 15 min).
  - The `vb_device` cookie and the new-device alert email.
- **Visible result:**
  - Sign-in sets the cookie, and `GET /api/me` returns the member.
  - Without a cookie it returns `401`. An unconfirmed email gets `403 auth.emailNotVerified` on protected routes.
  - The sixth wrong password returns `429`.
  - Signing in from a new device sends an email.
- **Needs first:** 03.
- **Introduces:** `cookie-parser`, `helmet`, `@nestjs/throttler`, `@nest-lab/throttler-storage-redis`.
- **Decisions needed:** none.

### 05 · Sign-up, confirm and sign-in screens (Web)
- **Boundary:** Web
- **Builds:**
  - The dev proxy so `/api/*` reaches the API.
  - The HTTP interceptor: credentials, `errors.<code>` mapping, and handling of offline or timeout.
  - `SessionStore` and route guards.
  - Screens: **Create account** (founder or investor), **Check your inbox** (shows the address, resend), **Confirm email** (opened from the link), **Sign in**, and an empty signed-in home placeholder.
  - Playwright set up with the first flow test.
- **Visible result:** on a phone-width browser, a new person creates an account, opens the link from Mailpit, signs in and reaches their home placeholder, in either language.
- **Needs first:** 01, 04.
- **Introduces:** `@playwright/test`, `@nx/playwright`.
- **Decisions needed:** none. The sign-in model is already settled in 02.

### 06 · Password reset and account security (API)
- **Boundary:** API
- **Builds:**
  - `POST /api/auth/password/forgot` (always `204`) and `/password/reset`. A reset revokes all sessions.
  - `PATCH /api/me` (locale).
  - `POST /api/me/email`, `/me/phone` and `/me/password`, each requiring `currentPassword`. An email change confirms the new address and alerts the old one.
- **Visible result:**
  - A reset email arrives in Mailpit, the new password works, and old sessions return `401`.
  - Changing email without the current password returns `403`.
- **Needs first:** 04.
- **Introduces:** none.
- **Decisions needed:** none.

### 07 · Profile, reset screens and tab bar (Web)
- **Boundary:** Web
- **Builds:**
  - **Forgot password** and **Reset password** screens.
  - The role-based **bottom tab bar** shell: Founder tabs Listing · Requests · Meetings · Profile, Investor tabs Listings · Requests · Meetings · Profile. Tabs other than Profile show empty states.
  - The **Profile** screen: language, theme toggle (System / Light / Dark), change phone, email and password, sign out, and sign out everywhere.
- **Visible result:**
  - A member resets a forgotten password from their phone.
  - In Profile, they switch language and theme and change their phone number. The change survives a reload.
- **Needs first:** 05, 06.
- **Introduces:** none.
- **Decisions needed:** **at which onboarding step the bottom tab bar first appears.**

---

## Phase 1b — Back-office foundations

### 08 · Staff sign-in and roles (API)
- **Boundary:** API
- **Builds:**
  - The `identities` and `staff_members` tables.
  - Staff sessions (`__Host-vb_staff_session`).
  - `POST /api/admin/auth/sign-in` and `/sign-out`, and `GET /api/admin/me`.
  - The `@StaffRoles()` guard.
  - A development seed with one staff member per role (invented data).
- **Visible result:**
  - A seeded reviewer signs in and `GET /api/admin/me` lists their roles.
  - A member cookie on `/api/admin/*` returns `401`, and a wrong role returns `403`.
- **Needs first:** 04.
- **Introduces:** `prisma/seed.ts`.
- **Decisions needed:** none.

### 09 · Admin shell and sign-in (Admin)
- **Boundary:** Admin
- **Builds:**
  - `apps/admin` sharing the `libs/ui` tokens.
  - The `vb-button` and `vb-icon` components.
  - The admin **Sign in** screen.
  - The navy **sidebar** layout (drawer below 768 px). Its items are hidden by role, and each page shows an empty state.
  - Theme toggle and Sign out in the sidebar footer.
- **Visible result:** each seeded staff member signs in and sees only the sidebar items their role allows, in light and dark.
- **Needs first:** 01, 08.
- **Introduces:** `@angular/cdk`.
- **Decisions needed:** **admin back-office language (French, English or both).**

### 10 · Staff management and audit trail (API)
- **Boundary:** API
- **Builds:**
  - The `audit_log` table, append-only (the database role has no `UPDATE` or `DELETE`), and `AuditService`.
  - `GET/POST/PATCH /api/admin/staff` for super admins: create staff, set roles, disable. Every change is audited.
- **Visible result:** a super admin creates a meeting coordinator through the API. The new account can sign in, and an `audit_log` row records who created it.
- **Needs first:** 08.
- **Introduces:** raw-SQL grant migration.
- **Decisions needed:** none.

### 11 · Staff screen (Admin)
- **Boundary:** Admin
- **Builds:** the **Staff** page for super admins: a list, a "New staff member" dialog, role checkboxes and a disable action. Built with the CDK table and dialog.
- **Visible result:** a super admin adds a reviewer from the admin app, and the reviewer then signs in.
- **Needs first:** 09, 10.
- **Introduces:** none.
- **Decisions needed:** none.

---

## Phase 2 — Onboarding and verification

### 12 · Private document upload (API)
- **Boundary:** API
- **Builds:**
  - MinIO in Docker, with three private buckets (`vb-identity`, `vb-applications`, `vb-funds`).
  - The `documents` table.
  - `POST /api/documents/uploads` (presigned POST, 15 min, type and size fixed), `/documents/:id/upload-url` and `/documents/:id/confirm` (HEAD check).
  - `GET /api/documents/:id/view-url` for the owner only (5 min).
- **Visible result:**
  - Uploading a test JPEG through the presigned POST puts it in the MinIO console under a random key.
  - `confirm` marks it `uploaded`.
  - Another member's `view-url` request returns `404`.
- **Needs first:** 04.
- **Introduces:** MinIO container, `@aws-sdk/client-s3`, `@aws-sdk/s3-presigned-post`, `@aws-sdk/s3-request-presigner`.
- **Decisions needed:** none.

### 13 · Identity verification submission (API)
- **Boundary:** API
- **Builds:** the `identity_verifications` table, `POST /api/identity/verifications` (ID front, ID back and selfie, all `uploaded` and owned by the caller) and `GET /api/identity/verifications/current`.
- **Visible result:** a member submits three uploaded document IDs and gets status `submitted`. Missing or foreign documents return `422`.
- **Needs first:** 12.
- **Introduces:** none.
- **Decisions needed:** none.

### 14 · Verify-your-identity screens (Web)
- **Boundary:** Web
- **Builds:**
  - The **Verify your identity** onboarding step: `vb-step-progress`, three `vb-upload-tile`s (ID front, ID back, selfie with the camera), image compression before upload, and resume after a dropped connection.
  - Explicit end states: Uploaded / Failed – retry / Paused.
  - Submit, then a "We're checking your identity" status.
- **Visible result:** on a phone, a member photographs their ID and takes a selfie. Each tile shows **Uploaded ✓**, even after turning data off and on mid-upload, and the submission shows "Awaiting review".
- **Needs first:** 05, 13.
- **Introduces:** `browser-image-compression`.
- **Decisions needed:** none.

### 15 · Identity review and notifications (API)
- **Boundary:** API
- **Builds:**
  - `GET /api/admin/identity-verifications` (and `/:id`).
  - `GET /api/admin/documents/:id/view-url`, which is audited `document.viewed`.
  - `POST …/approve` with ID type, number and date of birth. It creates or matches `identities`, enforces one identity per profile type and runs the age check.
  - `POST …/reject` with a required reason.
  - The `notifications` table (in-app copy and email outbox), the `send-notification` job, and the `email-outbox-sweep` job.
  - `GET /api/notifications` and `POST /api/notifications/:id/read` / `/read-all`.
- **Visible result:**
  - A reviewer approves a verification through the API.
  - The member gets a "Your identity is verified" email in Mailpit, and it appears in `GET /api/notifications`.
  - The document view and the decision each write an `audit_log` row.
  - Approving a second founder profile for the same ID number returns `409`.
- **Needs first:** 10, 13.
- **Introduces:** `@nestjs/schedule`, `maintenance` queue.
- **Decisions needed:** **minimum age (20 or 21).** Until it is set, approval refuses with `settings.minimumAgeMissing`.

### 16 · Notifications screen (Web)
- **Boundary:** Web
- **Builds:** the **Notifications** screen (bell in the app bar with an unread dot, a list, mark read and read all), and the identity status shown on home.
- **Visible result:** after approval in 15, the member sees "Your identity is verified" in the app and the dot clears when read.
- **Needs first:** 14, 15.
- **Introduces:** none.
- **Decisions needed:** none.


### 17 · Investor profile and source of funds (API)
- **Boundary:** API
- **Builds:**
  - The `settings` table (super-admin values).
  - `GET/PATCH /api/investor/profile`: planned amount, funds tier from the thresholds, preferred deal type and typical amount.
  - Source-of-funds documents (`vb-funds`), and `POST /api/investor/profile/submit`.
- **Visible result:** an investor sets a planned amount, and the response shows which documents that tier needs. Submitting without them returns `422`, and with them returns `submitted`.
- **Needs first:** 12.
- **Introduces:** none.
- **Decisions needed:** **source-of-funds thresholds in FCFA.** Until they are set, `submit` refuses with `settings.fundsThresholdsMissing`.

### 18 · Investor onboarding screens (Web)
- **Boundary:** Web
- **Builds:**
  - **Source of funds**: planned amount, then the documents required for it, then upload tiles.
  - **Preferences**: deal type and typical amount, using `vb-amount` and the FCFA formatting.
  - **Submit for review**, then an "Awaiting review" state on the Listings tab.
  - Preferences editable later in Profile.
- **Visible result:** on a phone, a verified-email investor completes identity, source of funds and preferences, and sees the Listings tab locked with "Awaiting review".
- **Needs first:** 07, 14, 17.
- **Introduces:** none.
- **Decisions needed:** none.

### 19 · Investor verification decision (API)
- **Boundary:** API
- **Builds:**
  - `GET /api/admin/investors` (and `/:id`), including their identity verification.
  - `POST /api/admin/investors/:id/approve` and `/reject` (reason required, audited, notified).
  - `RequireVerifiedInvestor`, which is now enforced.
  - The `usage_events` table, recording its first event `investor_verification_decided`.
- **Visible result:** after approval, the investor's `GET /api/me` shows the verified-investor level and an email arrives. A rejected investor gets the reason.
- **Needs first:** 15, 17.
- **Introduces:** none.
- **Decisions needed:** **whether a rejected investor can resubmit.** Until decided, rejection is final.

### 20 · Investor review screens (Admin)
- **Boundary:** Admin
- **Builds:**
  - The **Investors** queue (oldest first, CDK table).
  - The investor detail page: person card, ID and selfie, and source-of-funds documents opened in the CDK document viewer.
  - Identity approve, with the ID number and date-of-birth form.
  - The investor decision bar: Approve, and Reject with a reason dialog.
- **Visible result:** a reviewer opens an investor, views their documents, approves them from the admin app, and the investor's phone shows them as verified.
- **Needs first:** 09, 19.
- **Introduces:** none.
- **Decisions needed:** none.

---

## Phase 3 — Applications and screening

### 21 · Founder application (API)
- **Boundary:** API
- **Builds:**
  - The `applications` table.
  - `POST /api/founder/applications` (draft), `PATCH` (draft only, summary template fields), and business plan, registration and financials documents (`vb-applications`).
  - `POST …/submit`, which requires an identity verification already submitted. It records `application_submitted`.
  - `GET …/current` with the status timeline.
- **Visible result:** a founder creates, fills in and submits an application through the API. Editing after submit returns `409`, and a usage event row appears.
- **Needs first:** 13.
- **Introduces:** none.
- **Decisions needed:** **whether a rejected founder can apply again.** Until decided, one application per founder.

### 22 · Apply and application status screens (Web)
- **Boundary:** Web
- **Builds:**
  - **Apply**: individual or company, deal types, amount needed, and document tiles (company documents only for companies).
  - **Summary**: the fixed template, including title, town, sector, stage, problem, solution, use of funds and key figures.
  - **Submit**, then the **Listing tab** with `vb-status-timeline`: Submitted → Under review → Interview scheduled → Decision.
- **Visible result:** on a phone, a founder submits their application and sees the timeline at "Submitted". Draft progress is saved between visits.
- **Needs first:** 07, 14, 21.
- **Introduces:** none.
- **Decisions needed:** **whether a founder can edit a Live listing**, which affects whether the summary stays editable after approval.

### 23 · Screening and listing creation (API)
- **Boundary:** API
- **Builds:**
  - `GET /api/admin/applications` (oldest first) and `/:id`.
  - `POST …/start-review` (records the reviewer), `PATCH …/checklist` and `…/interview-notes`, and `POST …/schedule-interview`.
  - `POST …/approve`, which **creates the `listings` snapshot in the same transaction**, and `…/reject` (reason required).
  - Each step notifies the founder and writes the audit log. It records `application_decided` and `listing_live`.
- **Visible result:** a reviewer takes an application through review, interview and approval. The founder receives an email at each step, and a `live` listing row exists with the summary snapshot.
- **Needs first:** 15, 21.
- **Introduces:** none.
- **Decisions needed:** none.

### 24 · Application review screens (Admin)
- **Boundary:** Admin
- **Builds:**
  - The **Applications** queue.
  - The review page: founder identity (approve inline), documents in the viewer, the screening checklist (idea-stage or existing-business criteria from spec Section 06), interview scheduling and notes, and the summary preview.
  - The sticky decision bar: Approve, and Reject with a required reason.
- **Visible result:** a reviewer screens an application end to end in the admin app, and the founder's timeline on their phone moves to "Approved" with the listing live.
- **Needs first:** 20, 23.
- **Introduces:** none.
- **Decisions needed:** none.

---

## Phase 4 — Listings and interest requests

### 25 · Listings feed (API)
- **Boundary:** API
- **Builds:**
  - `GET /api/investor/listings` (verified investors only, `live` only, filtered by `dealType` with the preference as default, cursor pagination).
  - `GET /api/investor/listings/:id` through `toInvestorListingView`, with summary fields only and no founder identity.
  - `GET /api/founder/listing`.
  - Mapper key-set tests.
- **Visible result:** a verified investor gets the feed, and an unverified one gets `403`. The response contains no founder name, contact or document fields, and the key-set test proves it.
- **Needs first:** 19, 23.
- **Introduces:** none.
- **Decisions needed:** **whether listings expire after inactivity.** Until decided, a listing stays live until closed.

### 26 · Listings and listing detail screens (Web)
- **Boundary:** Web
- **Builds:**
  - The investor **Listings** feed: filter pills (kept in the URL), `vb-listing-card`, skeletons, empty state and Load more.
  - **Listing detail**: header, large amount, deal chips, Screened mark, the four summary sections, and `vb-risk-notice` (`legal.*` keys).
  - The founder's **Listing** tab now shows their live listing in the same layout.
- **Visible result:** a verified investor browses listings on a phone, filters by Loan or Profit-sharing, and opens one. The founder sees their own live listing.
- **Needs first:** 18, 22, 25.
- **Introduces:** none.
- **Decisions needed:** none. The legal wording uses the spec text and is listed under Blocked.

### 27 · Interest requests (API)
- **Boundary:** API
- **Builds:**
  - The `interest_requests` table, with a partial unique index for open requests.
  - `POST /api/investor/listings/:id/requests`. It is idempotent, and refuses self-requests and reviewer conflicts with `422`.
  - `GET /api/investor/requests`.
  - `GET /api/founder/requests`, through `toFounderRequestView` with no investor identity.
  - `POST /api/founder/requests/:id/accept` and `/decline`.
  - Notifications, audit and usage events.
  - `GET /api/admin/listings` and `/api/admin/requests` (read-only, any staff).
- **Visible result:** an investor requests a listing twice and gets one request. The founder sees it without the investor's name and accepts. A founder's own investor account is refused. Both sides get emails.
- **Needs first:** 25.
- **Introduces:** none.
- **Decisions needed:**
  - **what founders see on a request** (deal type and typical amount, or "Verified investor" only)
  - **whether an investor can request again after a decline or a `not_agreed` outcome**
  - **whether there is a cap on open requests**

### 28 · Requests screens (Web)
- **Boundary:** Web
- **Builds:**
  - The **I'm interested** button on listing detail, with the risk notice first and a sent state.
  - The investor **Requests** tab, with a status per request.
  - The founder **Requests** tab: Pending / Accepted / Declined tabs, `vb-request-card` with Accept and Decline, and the risk notice before accepting.
- **Visible result:** on two phones, an investor taps "I'm interested", the founder sees "Verified investor" and accepts, and the investor's request shows "Accepted".
- **Needs first:** 26, 27.
- **Introduces:** none.
- **Decisions needed:** none.

### 29 · Listings and requests lists (Admin)
- **Boundary:** Admin
- **Builds:** read-only **Listings** and **Requests** pages: CDK tables, status filters and badges from the Status Mapping.
- **Visible result:** any staff member sees every live and closed listing, and every request with its status.
- **Needs first:** 09, 27.
- **Introduces:** none.
- **Decisions needed:** none.

---

## Phase 5 — Meetings and closing

### 30 · Meetings, outcomes and closing (API)
- **Boundary:** API
- **Builds:**
  - The `meetings` table.
  - `GET /api/admin/meetings/queue`.
  - `POST /api/admin/requests/:id/meetings` (schedule) and `PATCH /api/admin/meetings/:id` (reschedule before an outcome).
  - `POST …/outcome`: `agreed`, `another_meeting_needed` (which leads to the next meeting) or `not_agreed`.
  - `POST /api/admin/listings/:id/close`, which closes all open requests on the listing in one transaction.
  - `GET /api/founder/meetings` and `/api/investor/meetings` (with `/:id`), showing area but not `address_note`.
  - Notifications, audit, and the usage events `meeting_scheduled`, `meeting_outcome_recorded` and `listing_closed`.
- **Visible result:** a coordinator schedules, records "another meeting needed", schedules again, records "agreed" and closes the listing. Open requests become `closed`, and both sides are notified at each step.
- **Needs first:** 27.
- **Introduces:** none.
- **Decisions needed:** **whether staff attend meetings and where meetings take place.** This decides whether `area` is free text or a list of VentureBridge locations.

### 31 · Meetings screens (Admin)
- **Boundary:** Admin
- **Builds:**
  - The **Meetings** queue of accepted requests needing a meeting.
  - A schedule dialog (date, time in Africa/Douala, area, staff-only address note).
  - The meeting page: record outcome, reschedule.
  - A **Close listing** action on the listing (danger confirm, after confirming with the founder by phone).
- **Visible result:** a coordinator runs a request from Accepted through to an agreed outcome and a closed listing, entirely in the admin app.
- **Needs first:** 29, 30.
- **Introduces:** none.
- **Decisions needed:** none.

### 32 · Meetings screens (Web)
- **Boundary:** Web
- **Builds:**
  - The **Meetings** tab for founders and investors: upcoming and past.
  - Meeting detail: when, area, "With one verified investor" or "With the founder", what to bring, and the off-platform notice.
  - Request statuses now show Meeting scheduled, Another meeting needed, Agreed, Not agreed and Closed.
- **Visible result:** both sides see the scheduled meeting on their phones. After the outcome, their request and listing statuses update.
- **Needs first:** 28, 30.
- **Introduces:** none.
- **Decisions needed:** none.

### 33 · Reminders and clean-up jobs (API)
- **Boundary:** API
- **Builds:**
  - `meeting-reminders` (24 h before, set in settings).
  - `abandoned-uploads` (deletes `pending_upload` documents older than 24 h and their objects).
  - `expire-tokens-and-sessions`.
  - Each job uses a Redis lock so only one instance runs.
- **Visible result:** a meeting scheduled for tomorrow produces reminder emails in Mailpit for both sides. An abandoned test upload disappears from MinIO after the job runs.
- **Needs first:** 30.
- **Introduces:** none.
- **Decisions needed:** none.

---

## Phase 6 — Oversight and release

### 34 · Oversight and recovery (API)
- **Boundary:** API
- **Builds:**
  - `GET /api/admin/audit-log` (super admin, cursor).
  - `GET /api/admin/usage-figures`: listings live, requests per listing, meetings held, and outcomes by type.
  - `GET/PATCH /api/admin/settings`: minimum age, funds thresholds, reminder timing.
  - Account recovery: `POST /api/admin/users/:id/change-email` (after an ID re-check) and `/disable`. Both are audited.
- **Visible result:** a super admin reads the audit trail of everything done in Units 10–33, sees the usage figures, and recovers a member's account, which signs out all their sessions.
- **Needs first:** 10, 17, 30.
- **Introduces:** none.
- **Decisions needed:** none.

### 35 · Audit log, figures, settings and recovery screens (Admin)
- **Boundary:** Admin
- **Builds:**
  - The **Audit log** page (filters by actor, action and date).
  - A **Usage figures** panel.
  - The **Settings** page.
  - An account-recovery dialog on a member's record.
- **Visible result:** a super admin sees who viewed which document and when, sets the minimum age and thresholds once the lawyer decides them, and recovers an account from the admin app.
- **Needs first:** 09, 34.
- **Introduces:** none.
- **Decisions needed:** none.

### 36 · Request expiry and data retention jobs (API) — *only once decided*
- **Boundary:** API
- **Builds:**
  - The `expire-requests` job: closes `pending` requests after N days and notifies both sides.
  - The `retention-purge` job: deletes documents of rejected applicants and closed or inactive accounts after the legal periods.
- **Visible result:** a pending request older than N days becomes expired with an email to both sides. A rejected applicant's documents vanish from MinIO after the retention period.
- **Needs first:** 33.
- **Introduces:** none.
- **Decisions needed:** **request expiry period** and **data retention periods.** Skip this unit until both are answered.

### 37 · Staging deployment
- **Boundary:** Infrastructure
- **Builds:**
  - The production email provider adapter.
  - Hosting for Node, PostgreSQL, Redis and S3-compatible storage.
  - A reverse proxy serving `app.` and `admin.` hosts with `/api` on each.
  - Environment secrets, and migrations run on deploy.
  - An encrypted private storage bucket.
  - The full Playwright suite run against staging.
- **Visible result:** the complete founder → investor → meeting → closed flow works on the staging URLs from a real phone over mobile data.
- **Needs first:** 35, plus 36 if its decisions are made.
- **Introduces:** the chosen email provider SDK and hosting configuration.
- **Decisions needed:** **email provider** and **hosting region** (which depend on the legal answer about storing data outside Cameroon). Inviting real users also needs the Section 13 legal answers and approved `legal.*` wording.

---

## Summary

| # | Unit | Boundary | Needs first |
| --- | --- | --- | --- |
| 01 | Workspace and Welcome screen | Web | — |
| 02 | Member sign-up | API | 01 |
| 03 | Email confirmation | API | 02 |
| 04 | Sign-in and sessions | API | 03 |
| 05 | Sign-up, confirm and sign-in screens | Web | 01, 04 |
| 06 | Password reset and account security | API | 04 |
| 07 | Profile, reset screens and tab bar | Web | 05, 06 |
| 08 | Staff sign-in and roles | API | 04 |
| 09 | Admin shell and sign-in | Admin | 01, 08 |
| 10 | Staff management and audit trail | API | 08 |
| 11 | Staff screen | Admin | 09, 10 |
| 12 | Private document upload | API | 04 |
| 13 | Identity verification submission | API | 12 |
| 14 | Verify-your-identity screens | Web | 05, 13 |
| 15 | Identity review and notifications | API | 10, 13 |
| 16 | Notifications screen | Web | 14, 15 |
| 17 | Investor profile and source of funds | API | 12 |
| 18 | Investor onboarding screens | Web | 07, 14, 17 |
| 19 | Investor verification decision | API | 15, 17 |
| 20 | Investor review screens | Admin | 09, 19 |
| 21 | Founder application | API | 13 |
| 22 | Apply and application status screens | Web | 07, 14, 21 |
| 23 | Screening and listing creation | API | 15, 21 |
| 24 | Application review screens | Admin | 20, 23 |
| 25 | Listings feed | API | 19, 23 |
| 26 | Listings and listing detail screens | Web | 18, 22, 25 |
| 27 | Interest requests | API | 25 |
| 28 | Requests screens | Web | 26, 27 |
| 29 | Listings and requests lists | Admin | 09, 27 |
| 30 | Meetings, outcomes and closing | API | 27 |
| 31 | Meetings screens | Admin | 29, 30 |
| 32 | Meetings screens | Web | 28, 30 |
| 33 | Reminders and clean-up jobs | API | 30 |
| 34 | Oversight and recovery | API | 10, 17, 30 |
| 35 | Audit log, figures, settings and recovery screens | Admin | 09, 34 |
| 36 | Request expiry and data retention jobs | API | 33 (+ decisions) |
| 37 | Staging deployment | Infrastructure | 35 |

| Phase | Spec step (Section 12) | Units | Count |
| --- | --- | --- | --- |
| 1 | Foundations | 01–07 | 7 |
| 1b | Foundations (back office) | 08–11 | 4 |
| 2 | Onboarding and verification | 12–20 | 9 |
| 3 | Applications and screening | 21–24 | 4 |
| 4 | Listings and interest requests | 25–29 | 5 |
| 5 | Meetings and closing | 30–33 | 4 |
| 6 | Oversight and release | 34–37 | 4 |
| **Total** | | | **37** |

## Decisions Needed, by Unit

Answer each before its unit starts. Units with no decision can go ahead.

| Before unit | Decision |
| --- | --- |
| 02 | One shared sign-in for a person's founder and investor accounts, or two |
| 07 | When the bottom tab bar first appears |
| 09 | Admin language |
| 15 | Minimum age (20 or 21). Approval refuses until set. |
| 17 | Source-of-funds thresholds. Submit refuses until set. |
| 19 | Can a rejected investor resubmit? |
| 21 | Can a rejected founder apply again? |
| 22 | Can a founder edit a Live listing? |
| 25 | Do listings expire after inactivity? |
| 27 | What founders see on a request, re-requests after decline or not agreed, and a cap on open requests |
| 30 | Do staff attend meetings, and where do meetings happen? |
| 36 | Request expiry period, and retention periods |
| 37 | Email provider and hosting region, plus legal sign-off before real users |
