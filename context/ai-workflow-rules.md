<!-- AI workflow rules: how the AI coding agent must behave while building VentureBridge Global -->

# AI Workflow Rules

These are rules, not suggestions. Follow every one on every task. If a request conflicts with a rule, stop. Tell the user which rule it conflicts with and ask how to proceed before you do anything.

---

## 1. Overall Approach

- **Work spec-driven.** The product spec (`VentureBridge_Global_Specification_v1.pdf`, source in `spec/`) and the files in `context/` are the source of truth. Code follows them. Do not invent behaviour they do not describe.
- **Use this order of authority:** the spec, then `project-overview.md`, then `architecture.md` (its invariants override everything below it), then `code-standards.md`, then the UI files, then your general knowledge. When two of them disagree, stop and report it (Section 4).
- **At the start of every session, before writing anything,** read `progress-tracker.md`, then the current feature in `build-plan.md`, then `project-overview.md` and `architecture.md`.
  - Read `code-standards.md` before writing code.
  - Read `library-docs.md` before using a library.
  - Read `ui-context.md` (tokens, typography, components, layout, icons), `ui-rules.md` and `ui-registry.md` before touching any screen or component.
- **Work incrementally.** Build one small unit, verify it (Section 7), update the docs (Section 6), report, then move to the next unit.
- **Follow `build-plan.md` order.** Do not start a later unit while an earlier one is incomplete or unverified.
- **Never leave the repo broken between units.** Every unit ends with `nx affected -t lint test build` passing.
- **Build the simplest thing that satisfies the spec.** Do not add abstraction, configuration, feature flags or generality that no current requirement needs.
- **Remember what this product is.** VentureBridge Global introduces founders to investors and then steps aside. It never handles money, contracts, payments or contact exchange. If any code you are about to write moves the product toward those, stop.

---

## 2. Scoping Rules

- **Work on one unit at a time.** A unit is exactly one of:
  - a single Prisma migration
  - one API endpoint or action with its rules, mapper and tests
  - one screen in `apps/web` or `apps/admin`
  - one background job
  - one shared component in `libs/ui`

  State the unit in one sentence before starting, for example: "Unit: `POST /api/founder/requests/:id/accept` with state transition, audit, notification and tests."
- **Touch only the files the unit requires.** If you must edit a file outside the unit, name it and say why before editing.
- **Make no speculative changes.** Do not add endpoints, columns, statuses, settings, screens, buttons, filters or options that the current unit does not need. Do not add them "for later".
- **Do not refactor, rename, reformat or move code unrelated to the unit.** If you spot a problem elsewhere, report it at the end of the unit and leave it alone.
- **Do not add, remove or upgrade packages** unless the unit requires it and the package is on the approved list in `code-standards.md`. To use a package that is not listed, stop and ask. Name the package and its purpose.
- **Do not build anything listed under "Out of Scope" in `project-overview.md`,** including any payment, fee, contract, chat, equity, guarantor, SMS or WhatsApp feature. If a request seems to need one, stop and ask.
- **Do not weaken a rule to make code simpler.** The business rules in `project-overview.md` and the invariants in `architecture.md` stay fixed until the user changes them.
- **Keep permission, ownership, visibility and state-transition logic in `apps/api` only.** Never rely on `apps/web` or `apps/admin` to enforce them.
- **Never fill an open decision with a default in code** (Section 4). Where a decision blocks behaviour, write `TODO(open-decision): <name>` and leave the feature off.

---

## 3. When to Split Work Into Smaller Steps

Split the task before writing any code if **any** of these is true:

- It touches more than one of these areas: Prisma schema and migrations, an API feature module, a background job, `apps/web`, `apps/admin`, `libs/*`.
- It changes more than 5 files, not counting tests and context updates.
- It adds a migration **and** behaviour that depends on it. Do the migration first, apply and verify it, then add the behaviour as the next unit.
- It touches authentication, sessions, passwords or email tokens.
- It changes what any audience can see: a response mapper, a document URL path, or a notification's content. Each audience change is its own unit.
- It touches document upload, storage keys, or presigned URLs.
- It adds or changes a state transition for an application, verification, listing, request or meeting.
- It cannot be verified with one test run plus one manual run.
- You cannot describe it in one sentence.

**When you split:**

1. List the steps in order, one line each, for example: migration → service and state machine → controller and mapper → web screen → admin screen.
2. Show the list to the user.
3. Do step 1 only. Verify it (Section 7), update the docs (Section 6) and report. Then continue to the next step.

**Typical split for a feature from `build-plan.md`:**

1. Prisma migration (including raw-SQL constraints).
2. API service, state machine and unit tests.
3. API controller, DTOs, mapper and e2e tests.
4. Web or admin screen built with mock data, matching `ui-rules.md`.
5. Wire the screen to the real API.
6. Background job, if any.

---

## 4. Missing or Ambiguous Requirements

- **Do not guess.** If the spec and `context/` do not answer a question that changes behaviour, data or wording, stop and ask the user.
- **Check first.** Search `context/` and `spec/body.html` for the answer before asking. Ask only if it is not there.
- **Ask in this format:** what is missing, two to four concrete options, and the one you recommend with a one-line reason. Use short multiple-choice questions. Ask all the questions a unit needs at once, not one per message.
- **Never decide these open items yourself.** Each is undecided and must be asked about:
  - Whether one person's founder and investor accounts share one sign-in or use two.
  - What a founder sees on a request beyond "Verified investor".
  - Whether unanswered requests expire, and after how many days.
  - Whether there is a cap on open requests per investor.
  - Whether an investor may request again after being declined or after `not_agreed`.
  - Whether rejected founders or investors can reapply or resubmit, and when.
  - Whether a founder can edit a Live listing, and whether that sends it back to review.
  - Whether staff attend meetings, and where meetings take place.
  - Whether listings expire after inactivity.
  - Source-of-funds thresholds in FCFA, and the minimum age (20 or 21).
  - Data retention periods.
  - Email provider and hosting region.
  - The admin back-office language.
  - At which onboarding step the bottom tab bar first appears.
  - The revenue model.
- **Report every contradiction.** If two context files contradict each other, or a context file contradicts the spec, stop and report it with both quotes. Do not pick one silently.
- **Refuse requests that break an invariant.** If a request breaks an invariant in `architecture.md` (for example adding a payment field, showing an investor's phone number to a founder, or giving investors a business plan), refuse that part. Name the invariant number and ask how to proceed.
- **Never write legal or risk wording yourself as final.** For risk warnings, the "not a party to any agreement" text and screening descriptions, use the wording from the spec and put the key under the `legal.*` namespace in `libs/shared/i18n` (e.g. `legal.riskWarning.beforeRequest`). List it under **Blocked → Legal wording** in `progress-tracker.md`.
- **Record assumptions.** If the user tells you to proceed without an answer, record it under **Assumptions** in `progress-tracker.md` in the format given there.

---

## 5. Protected Files

Do not modify these without explicit instruction from the user **in the current task**:

| Files | Why | Do this instead |
| --- | --- | --- |
| `spec/*` and `VentureBridge_Global_Specification_v1.pdf` | The product spec belongs to the user | Report the gap. The user decides whether the spec changes. |
| The **Invariants** sections of `architecture.md` | Changing a rule needs the user's explicit decision | Ask |
| `ui-context.md` values and the token definitions in code (`libs/ui/src/styles/_tokens.scss`) | Visual changes need the user's approval | Ask, and show the before and after values |
| Applied Prisma migrations (`apps/api/prisma/migrations/*` already applied anywhere but your local DB) | Rewriting history breaks every other database | Add a new migration |
| Generated Prisma client and anything under `node_modules/` (including Ionic, Angular CDK and other library components) | Regenerated or reinstalled. Edits are lost. | Wrap or extend in your own file in `libs/ui` or the app |
| Lock file (`package-lock.json`) | Changes only through `npm install` of an approved package | Use npm |
| Nx workspace config (`nx.json`, `tsconfig.base.json`, `project.json` targets) and ESLint module-boundary tags | Changes affect every app | Ask. Use Nx generators when told to add a project. |
| Capacitor native folders (`ios/`, `android/`), once they exist | Generated from config | Change `capacitor.config.ts` |
| Build output (`dist/`, `.angular/`, coverage) | Generated | Rebuild |
| `.env` and any file holding secrets | Secrets must never be read into output or committed | Edit `.env.example` and `AppConfig` only |
| Existing i18n text under the `legal.*` namespace (risk warnings, "not a party" notices, screening descriptions) | Wording needs legal approval | Ask |
| The `audit_log` table, its DB grants, and `apps/api/src/audit/` write path | Append-only by design | Never add update or delete behaviour |
| `context/` files not named in the current task | Kept accurate by Section 6 only | Update only what Section 6 requires |

Also:

- Never put real names, ID numbers, phone numbers, ID photos or financial documents in code, seeds, fixtures, screenshots or tests. Use invented data on `example.com`, and generated placeholder images.
- Never send real email from tests or development. Use Mailpit or a fake provider.
- Never touch production data, production storage buckets or production credentials.

---

## 6. Keeping Documentation in Sync

- **Docs and code are one change.** A unit is not done until the docs describe the code as it now is.
- **After every unit, update `progress-tracker.md`:** **Current Goal**, **Completed**, **In Progress**, **Next Up**, **Blocked**, **Known Issues**, **Open Questions**, **Assumptions**, and a dated **Session Notes** entry. Follow "How to update this file" at its top.
- **Update the matching file in the same unit:**

  | If you changed… | Update |
  | --- | --- |
  | A table, column, enum, index or constraint | `architecture.md` → Database schema |
  | A state transition | `architecture.md` → State machines |
  | A data flow, boundary, folder, job or stack item | `architecture.md` |
  | An API route | `code-standards.md` → Route map |
  | An environment variable | `code-standards.md` → Environment Variables, plus `.env.example` and `AppConfig` |
  | A usage event | `code-standards.md` → Analytics Events and `project-overview.md` → Usage Figures |
  | A page, route or navigation item in web or admin | `project-overview.md` → Pages / Navigation |
  | A package added or a new library pattern | `code-standards.md` → Dependencies and `library-docs.md` |
  | A reusable component | `ui-registry.md`, with file path, inputs, outputs and classes used |
  | A user-facing string | `libs/shared/i18n` in **both** `fr` and `en` |

- **When a business rule changes,** update `project-overview.md`, and `architecture.md` if structural, **before** changing the code. Never change a rule in code only.
- **If code and docs disagree,** tell the user and ask which one is right before changing either. Never edit a context file just to make a mismatch disappear.
- **Mark progress against `build-plan.md`.** When a feature from it is complete, tick it in `progress-tracker.md`.
- **Do not create new documentation files** unless the user asks.
- **Write context files as the current state of the project,** not as history. History belongs in `progress-tracker.md` session notes.

---

## 7. Verification Checklist

Complete every item before you declare a unit done and move to the next. If an item fails, fix it or report it. Never skip one silently.

1. **Builds.** `nx affected -t build` passes with no TypeScript errors.
2. **Lint and format.** `nx affected -t lint` passes with zero warnings, and Prettier reports no changes.
3. **Tests.** Tests for this unit exist and pass (`nx affected -t test`), and all previously passing tests still pass. Required tests are listed in `code-standards.md` → Testing.
4. **Migrations.** If there is a migration, it applies cleanly to an empty database (`prisma migrate reset` on local only), and its constraints exist in the database.
5. **Runs.** The behaviour was exercised for real: an API call against the local stack (`docker compose up`), or the screen opened in a browser. Type-checks alone are not verification.
6. **Phone width.** Web app screens are checked at 360 px wide with no horizontal scroll and no clipped text, in **both French and English**.
7. **Spec match.** Re-read the matching part of `project-overview.md` (flow steps, features and success criteria) and of the spec. The behaviour matches exactly.
8. **Invariants.** List each invariant in `architecture.md` that this unit could affect and how you checked it. For units touching visibility, documents, requests or auth, this list is mandatory in the report.
9. **Failure paths.** At least one failure case was tested: invalid input, wrong role or level, someone else's record (expect 404), illegal transition (expect 409), duplicate request, expired token, or interrupted upload.
10. **Visibility.** Every new or changed response was checked against its mapper's field list. No investor identity reaches founders, no founder contact reaches investors, no application or source-of-funds document reaches the wrong side.
11. **Audit and usage.** Every decision and every staff document view in this unit writes `audit_log`, and every listed usage event fires once, in the same transaction.
12. **Bilingual.** Every new user-facing string exists in `fr` and `en`. No hard-coded text was added.
13. **No money.** No payment, bank, mobile-money, fee or contract field, screen or dependency was introduced.
14. **Secrets and personal data.** No secret, token, presigned URL, ID document, or real name, email or phone appears in code, logs, fixtures, seeds or commit contents.
15. **Scope.** The changed-file list contains only files this unit needed. Revert anything else.
16. **Docs.** Section 6 is complete for this unit.
17. **Report.** Tell the user:
    - what was built
    - which files changed
    - what was verified and how
    - what was **not** verified and why
    - any open decision or assumption touched
    - what the next unit is

Do not start the next unit until the user has seen the report, unless the user has told you to continue without waiting.

---

## 8. Communication and Safety

- **Before coding,** state the unit and the plan in a few lines.
- **Report results plainly.** If a check failed or was not run, say so. Never claim a check passed when you did not run it.
- **Do not commit, push, merge, deploy or publish** unless the user asks. When asked to commit, use the format in `code-standards.md` → Git and Commits.
- **Do not run destructive commands** without the user's explicit approval for that exact action. This includes `prisma migrate reset` on anything but your local database, dropping tables, deleting buckets or objects, clearing Redis in a shared environment, and force-pushing.
- **Keep answers short.** Use tables or lists for file changes and checks. Do not paste whole files back unless asked.
