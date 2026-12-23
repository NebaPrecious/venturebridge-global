<!-- Project overview: what we are building, why, and who it is for. Source of truth for product decisions: VentureBridge_Global_Specification_v1.pdf (HTML source in spec/). If this file and the spec disagree, the spec wins; flag the conflict instead of choosing. -->

# Project Overview

**Product:** VentureBridge Global (formerly KolaFunds)
**Tagline:** Where promising ideas meet trusted investors.
**Version:** 1, web app first
**Launch market:** Cameroon only. French and English. Amounts in FCFA.
**Last updated:** 2026-12-23

---

## About the Project

VentureBridge Global is a phone-first web app that connects screened Cameroonian founders and businesses with verified investors, then steps aside. Founders apply with identity documents and a business plan, and registered companies also submit registration and financial documents. The VentureBridge team screens each application with a document review and an interview. Approved founders get a standardised summary listing that only verified investors can see. An investor sends a one-tap interest request. The founder accepts or declines it without learning who the investor is. For each accepted request, the VentureBridge team arranges an in-person meeting where the two sides exchange names, contact details and full documents. Everything after that happens off the platform, between the founder and the investor: negotiation, contracts, payments, repayments and reporting. The team records only the outcome of each meeting. The platform never holds, moves or tracks money, is never a party to any agreement, and charges no fees in version 1.

---

## The Problem It Solves

**For founders.** Many young Cameroonians have viable ideas but cannot raise enough money to start or to operate at a meaningful scale. A large share of new businesses close within six to twelve months, often for lack of capital rather than lack of potential.

**For investors.** Many young people have savings they want to grow, but they have no trustworthy way to find promising businesses or to know that the founder is who they claim to be.

**Before VentureBridge Global:** funding depends on personal networks, and neither side can check the other.
**After:** a founder who passes a documented screening is visible to investors who have proven their identity and source of funds, and the VentureBridge team brings them face to face.

---

## Goals

1. Give screened founders, both idea-stage individuals and registered companies, a direct route to verified investors.
2. Give investors access only to businesses that have passed a documented screening of their documents plus an interview with the founder.
3. Protect both sides with verification. Founders show ID, a selfie, a business plan, and company documents if registered. Investors show ID, a selfie, an age check, and source-of-funds documents scaled to the amount they plan to invest.
4. Keep the platform completely out of money and contracts. No payments, no payment details, no contracts, no fees.
5. Keep personal contact details and full business documents out of the app. They are exchanged only at the in-person meeting.
6. Work reliably on low-cost Android phones over weak, expensive mobile data, in both French and English from day one.
7. Record listings, requests, meetings and outcomes, so a revenue model can be chosen from real figures after version 1.
8. Stay buildable by one developer. Ship a mobile-first web app first and package it for the Play Store and App Store later from the same codebase.

---

## Target Users

| User | Who they are | What they want |
| --- | --- | --- |
| Founder (individual) | An adult with an idea or an informal, unregistered business. | Funding to start or grow, through a loan or a profit-sharing partnership. |
| Founder (company) | A registered business with about two years of trading history. | Funding to scale, for example a second site or more stock or equipment. |
| Investor | A verified adult, minimum age 20 or 21 (pending legal advice), with savings to invest. | Safe access to screened businesses, matched to their preferred deal type and typical amount. |
| VentureBridge team | Internal staff working in the admin back office on a computer. | To screen fairly, verify investors, arrange meetings and record outcomes, with every action logged. |

**Usage conditions:** most founders and investors use lower-cost Android phones on mobile data that is expensive and often unstable.

**One person, two accounts:** one verified identity may hold one founder account and one investor account, never more than one of each. A person can never send an interest request on their own listing.

---

## Core User Flow

The full journey, from first visit to a closed listing. **[F]** = founder, **[I]** = investor, **[T]** = VentureBridge team, **[S]** = system.

### Stage 1: Founder onboarding and screening

1. **[F]** Opens the web app, picks English or Français, taps **Create an account**, and chooses **I'm a founder**.
2. **[F]** Enters their full name as written on their ID card, email, phone number (+237) and a password of at least 10 characters.
3. **[S]** Sends an email confirmation link. The account can do nothing else until the link is opened.
4. **[F]** Uploads photos of the front and back of their ID card and takes a selfie. **[S]** compresses the photos before upload, resumes uploads that are interrupted, and shows whether each upload finished.
5. **[F]** Submits an application: business plan, accepted deal types (loan, profit-sharing or both) and the amount needed in FCFA. Registered companies also upload registration documents and about two years of financial history.
6. **[F]** Fills in the fixed summary template: title, town, sector, stage (idea or existing business), the problem, the solution, what the money is for, and key figures.
7. **[S]** Sets the application to **Submitted** and adds it to the admin review queue, oldest first.
8. **[T]** A screening reviewer takes the application, moving it to **Under review**. They verify the documents against the written criteria and schedule an interview, moving it to **Interview scheduled**. The interview is arranged by phone and recorded in the app.
9. **[T]** The reviewer approves or rejects the application with a written reason. The decision is saved with the reviewer's name.
10. **[S]** Emails the founder and shows an in-app notification at every status change. If approved, the summary listing becomes **Live**. If rejected, the founder sees the reason.

### Stage 2: Investor onboarding and verification

11. **[I]** Creates an account with **I'm an investor**, using the same sign-up and email confirmation as founders (steps 1–3).
12. **[I]** Uploads ID card photos and a selfie. **[S]** runs the age check.
13. **[I]** Enters the amount they plan to invest. **[S]** shows which source-of-funds documents that amount requires: ID only for small sums, payslips or bank or mobile-money statements above a first threshold, and a closer review above a second threshold. The thresholds are still to be set with the lawyer.
14. **[I]** Uploads the required documents and sets preferences: preferred deal type and typical investment amount.
15. **[T]** A screening reviewer approves or rejects the investor verification.
16. **[S]** Unlocks the listings feed only after approval. Unverified investors cannot see listings or send requests.

### Stage 3: Interest and acceptance

17. **[I]** Browses live listings. The feed is filtered by their preferred deal type by default and can be switched to show all.
18. **[I]** Opens a listing summary, reads the risk warning, and taps **I'm interested**. The request carries no amount, no terms and no message.
19. **[S]** Creates the request with status **Pending** and notifies the founder. The request is blocked if the investor is the same verified person as the founder, or a staff member who reviewed that business.
20. **[F]** Sees the request as "Verified investor", with the investor's preferred deal type and typical amount but no name or contact details. They read the risk warning and tap **Accept** or **Decline**. A founder may accept several requests on the same listing.
21. **[S]** On **Decline**, tells the investor with no further detail. On **Accept**, sets the request to **Accepted** and adds it to the meeting coordinator's queue.

### Stage 4: The in-person meeting

22. **[T]** A meeting coordinator phones both sides and sets a date, time and place. Each accepted investor gets a separate meeting.
23. **[S]** Sets the request to **Meeting scheduled** and shows both sides the meeting date, time, area and what to bring. The exact address is confirmed by phone.
24. **[F] + [I]** Meet face to face. They exchange names and contact details, and the founder shares the full business plan and documents directly.
25. **[T]** The coordinator records one outcome:
    - **Agreed**: they will work together and continue off the platform.
    - **Another meeting needed**: the coordinator schedules the next meeting (back to step 22).
    - **Not agreed**: the request is closed.

### Stage 5: After the meeting and closing

26. **[F] + [I]** Agree terms, sign and pay entirely off the platform. VentureBridge Global records none of it.
27. **[T]** After every **Agreed** outcome, the coordinator asks the founder whether more funding is still needed.
28. **[T]** If no more is needed, the coordinator closes the listing. **[S]** sets the listing to **Closed**, hides it from investors and closes any remaining open requests on it.

---

## Pages

Proposed route map. Routes can change in `architecture.md`; the screens themselves come from the spec.

### Web app: founders and investors (Ionic + Angular, phone-first)

```
/welcome                         → Landing: logo, tagline, Create an account, Sign in, EN | FR toggle
/sign-up                         → Role choice (founder / investor), name, email, phone, password
/sign-in                         → Email and password
/verify-email                    → "Check your inbox", shows the address used, resend link
/forgot-password                 → Request a reset link
/reset-password                  → Set a new password from the emailed link

/onboarding/identity             → ID card front, back and selfie upload (both roles)

/founder/apply                   → Business plan, company documents, deal types, amount needed
/founder/apply/summary           → Fixed summary template
/founder/listing                 → Application status timeline, then the live listing and its status
/founder/requests                → Interest requests: Pending / Accepted / Declined tabs
/founder/meetings                → List of scheduled and past meetings
/founder/meetings/:id            → Meeting date, area, what to bring, off-platform warning

/investor/source-of-funds        → Planned amount, required documents, upload
/investor/preferences            → Preferred deal type, typical amount
/investor/listings               → Listings feed with deal-type filter
/investor/listings/:id           → Listing summary, risk warning, I'm interested
/investor/requests               → Status of every request sent
/investor/meetings               → List of scheduled and past meetings
/investor/meetings/:id           → Meeting details

/notifications                   → In-app copy of every email notification
/profile                         → Language, phone, email, password (password re-entry needed), sign out everywhere
```

### Admin back office: VentureBridge team (Angular, desktop)

```
/applications                    → Founder review queue, oldest first
/applications/:id                → Documents (expiring links), checklist, interview, notes, approve / reject with reason
/investors                       → Investor verification queue
/investors/:id                   → ID, selfie, age, source-of-funds documents, approve / reject
/listings                        → Live and closed listings, close a listing
/requests                        → Every interest request and its status
/meetings                        → Accepted requests to schedule, upcoming meetings
/meetings/:id                    → Date, place, attendees, record outcome
/audit-log                       → Who viewed, approved or changed what, and when (super admin)
/staff                           → Staff accounts and permissions (super admin)
```

---

## Navigation

**Web app:** a bottom tab bar with four tabs.

| Role | Tabs, in order |
| --- | --- |
| Founder | Listing · Requests · Meetings · Profile |
| Investor | Listings · Requests · Meetings · Profile |

Onboarding and detail screens use a top app bar with a back arrow (‹) and no tab bar.

**Admin back office:** a left sidebar with Applications, Investors, Listings, Requests, Meetings, Audit log and Staff. A count badge shows items waiting for action. Each staff member sees only the items their role permits.

---

## Features

### Accounts and access

- Email and password sign-in. No SMS codes and no social sign-in.
- Email confirmation link, required before any other action.
- Password reset by an emailed link that expires after a short time.
- Password re-entry before changing email, phone number or password.
- Minimum password length, a blocklist of common passwords, and a limit on repeated sign-in attempts.
- Email alert when an account is opened on a new device, and a "sign out everywhere" option.
- Recovery after losing access to an email address goes through the team with ID re-verification, never an automatic reset.
- Phone number collected as contact information only, not used to sign in.

### Founder onboarding and applications

- Identity check with ID card front, back and selfie.
- Application with business plan, deal types, amount needed, and company documents for registered businesses.
- Fixed summary template, reviewed during screening.
- Status timeline: Submitted → Under review → Interview scheduled → Approved / Rejected, with a reason.

### Investor onboarding and verification

- Identity check with ID card, selfie and age check.
- Tiered source-of-funds documents based on the planned investment amount.
- Preferences: preferred deal type and typical amount.
- Listings locked until the team approves the verification.

### Listings and interest requests

- Standardised summary listings with a "Screened" badge, amount in FCFA, and deal-type chips (Loan, Profit-sharing).
- Feed filtered by deal type, defaulting to the investor's preference.
- One-tap "I'm interested" request, with no terms, amount or message.
- Founder sees requests without the investor's identity and accepts or declines each one. Several requests can be accepted per listing.
- Risk warnings shown before an investor sends a request and before a founder accepts one.
- Listing statuses: Under review, Live, Rejected, Closed.
- Request statuses: Pending, Declined, Accepted, Meeting scheduled, Another meeting needed, Agreed, Not agreed.

### Meetings and closing

- Meeting coordinator queue of accepted requests.
- Meeting scheduling with date, time and place, and one separate meeting per accepted investor.
- Meeting details screen for both sides.
- Outcome recording: Agreed, Another meeting needed, Not agreed.
- Listing closure by the team after an agreement, once the founder confirms no more funding is needed. Remaining open requests close automatically.

### Admin back office

- Review queues for founder applications and investor verifications.
- Document viewer using links that expire after a few minutes, with every view logged.
- Screening checklist, interview scheduling and interview notes.
- Approve or reject with a mandatory reason, saved with the reviewer's name.
- Staff roles:
  - Screening reviewer.
  - Meeting coordinator.
  - Super admin: staff, permissions, account recovery, settings and audit log.
- Audit log of who viewed, approved or changed what, and when.
- Usage figures: listings live, requests per listing, meetings held, outcomes by type.

### Notifications

- Transactional email for confirmation, password reset and every status change.
- An in-app copy of every notification, for users who rarely check email.

### Platform qualities

- French and English throughout, switchable at any time. Amounts formatted in FCFA, for example `3 500 000 FCFA`.
- Light pages and image compression before upload.
- Resumable uploads and explicit success or failure states, so a user always knows whether an upload or request went through.
- All documents kept in private, encrypted storage, never in a public folder.

---

## In Scope (Version 1)

- Mobile-first web app for founders and investors (Ionic + Angular), used in the phone's browser.
- Admin back office web app for the VentureBridge team (Angular), used on a computer.
- Email and password sign-in with email confirmation.
- Founder and investor onboarding with ID card and selfie verification.
- Tiered source-of-funds checks for investors.
- Founder screening with document review and an interview, against written criteria.
- Standardised summary listings.
- Loan and profit-sharing as deal-type labels only.
- Interest requests, accepted or declined by the founder without seeing the investor's identity.
- Several accepted requests per listing.
- In-person meetings arranged by the team, with outcomes recorded.
- Listings closed by the team after an agreement.
- Staff permission levels and a full audit log.
- Email and in-app notifications.
- French and English.
- Usage figures for a future revenue decision.

---

## Out of Scope (Version 1)

| Not building | Why |
| --- | --- |
| Any payment, transfer, wallet, escrow or holding of funds | Every payment happens off the platform. This avoids payment licensing and the payment, ledger and reconciliation work. |
| Collecting bank or mobile-money account details | Not needed when no money moves through the app. |
| Fees, subscriptions or any other revenue | The revenue model is decided after version 1, using real usage figures. |
| Contracts: templates, e-signing or storage | Agreements are made between founder and investor off the platform. VentureBridge Global is never a party to them. |
| Repayment tracking, profit reports, late-payment reminders | Nothing is tracked after the meeting outcome. |
| Structured offers or negotiation in the app | The request is interest only. Terms are agreed face to face. |
| Full business documents shown to investors | Investors see the summary only. Full documents are shared in person. |
| In-app chat or contact details in the app | Contact is exchanged only at the in-person meeting. |
| Equity deals | These need a registered company, statute changes and RCCM registration under OHADA law, and may fall under strict securities regulation. |
| Guarantor checks during screening | Any guarantor is agreed off the platform. |
| SMS or WhatsApp sign-in or alerts | Cost per message. Can be added later if email proves too weak. |
| Play Store and App Store releases | Come after version 1, from the same codebase, once developer accounts are open. |
| A finance staff role | No money moves, so there is nothing for it to do. |
| Markets outside Cameroon | Launch market is Cameroon only. |

---

## Data Architecture

Full schema lives in `architecture.md`. These are the core entities and their rules.

### User and identity

- **Holds:** email, phone, password hash, language, founder and/or investor profile, ID photos, selfie, verification status. Staff accounts are a separate table (see `architecture.md`).
- **Changes when:** the user signs up or edits their profile, and when staff approve or reject a verification.
- **Used for:** sign-in, the one-identity-two-accounts rule, and the self-request block.
- **Visible to:** the user and authorised staff only. ID photos and selfies are never shown to other users.

### Source-of-funds documents

- **Holds:** payslips, and bank or mobile-money statements.
- **Visible to:** authorised staff only. Never shown to founders.

### Application

- **Holds:** business plan, registration documents, financial history, interview notes, and decisions with reviewer and reason.
- **Visible to:** the founder and screening staff. Never shown to investors.

### Listing

- **Holds:** the summary fields, amount needed, accepted deal types and status.
- **Visible to:** verified investors, only while the listing is Live.

### Interest request

- **Holds:** listing, investor, status and dates.
- **Visible to:** the investor and staff. The founder sees it without the investor's identity.

### Meeting

- **Holds:** request, date, time, place, attendees and outcome.
- **Visible to:** the founder, the investor and staff.

### Audit log

- **Holds:** who viewed, approved or changed what, and when.
- **Rules:** append-only, visible to super admins only.

---

## Tech Stack

- **Web app (founders and investors):** Ionic with Angular. Same codebase packaged for app stores later.
- **Admin back office:** Angular, sharing components and types with the web app.
- **Backend API:** NestJS (Node.js, TypeScript). Every rule about who may see or do what is enforced here.
- **Database:** PostgreSQL.
- **Background jobs:** NestJS scheduler, BullMQ with Redis, for the email queue, meeting reminders and tidying unanswered requests.
- **File storage:** private, encrypted, S3-compatible storage, with documents opened through expiring links.
- **Email:** a transactional email provider (not chosen yet).
- **Hosting:** not chosen yet. Depends on legal advice about storing personal data outside Cameroon.
- **Language:** TypeScript end to end, with types shared between app, admin and API.

---

## Usage Figures (Analytics Events)

Recorded from version 1 to inform the revenue decision. Names are proposed and will be finalised in `code-standards.md`.

```typescript
application_submitted       // { applicationId, founderType: 'individual' | 'company', dealTypes, amountFcfa }
application_decided         // { applicationId, decision: 'approved' | 'rejected', reviewerId }
investor_verification_decided // { investorId, decision: 'approved' | 'rejected', fundsTier }
listing_live                // { listingId, dealTypes, amountFcfa, sector, town }
interest_request_sent       // { requestId, listingId }
interest_request_answered   // { requestId, answer: 'accepted' | 'declined' }
meeting_scheduled           // { meetingId, requestId, meetingNumber }
meeting_outcome_recorded    // { meetingId, outcome: 'agreed' | 'another_meeting' | 'not_agreed' }
listing_closed              // { listingId, agreedCount }
```

---

## Success Criteria

Version 1 is **done** when all of the following are true in a deployed build.

### End-to-end flow

- [ ] A new founder can sign up, confirm their email, verify their identity, submit an application and summary, and follow its status to Approved or Rejected (with reason), entirely on a phone browser.
- [ ] A new investor can sign up, confirm their email, verify their identity and age, upload source-of-funds documents matching their planned amount, set preferences, and see listings only after staff approval.
- [ ] An investor can send an interest request, the founder can accept or decline it, the coordinator can schedule a meeting, and both sides see the meeting details.
- [ ] The coordinator can record each of the three outcomes. "Another meeting needed" leads to a new meeting. Closing a listing hides it from investors and closes its remaining requests.
- [ ] A founder can accept more than one request on the same listing, and each accepted investor gets a separate meeting.

### Rules the system enforces (in the API, not only the UI)

- [ ] No screen, API response or email exposes an investor's name, email or phone to a founder, or a founder's contact details to an investor.
- [ ] No API response gives an investor a business plan, registration document, financial document or interview note. Investors receive summary fields only.
- [ ] No API response gives a founder source-of-funds documents.
- [ ] An unverified investor gets no listings and cannot create a request.
- [ ] A person cannot send a request on their own listing. A staff member cannot send a request on a business they reviewed.
- [ ] No identity can hold more than one founder account or more than one investor account.
- [ ] Every approval and rejection is stored with the reviewer and a non-empty reason.
- [ ] Every staff view of a sensitive document creates an audit log entry, and document links expire after a few minutes.
- [ ] The app contains no payment screen, no field for bank or mobile-money details, and no fee.

### Quality

- [ ] Every user-facing string exists in both French and English, and switching language changes the whole app.
- [ ] Every amount is shown in FCFA with space-separated thousands.
- [ ] Photos are compressed before upload. An interrupted upload resumes or shows a clear failure, never an ambiguous state.
- [ ] Every status change sends an email and appears in the in-app notifications.
- [ ] Risk warnings appear before an investor sends a request and before a founder accepts one. The wording is approved by the lawyer.
- [ ] Staff can do only what their role permits (reviewer, coordinator, super admin).
- [ ] All usage-figure events above are recorded.

### Ready for real users

- [ ] The Section 13 legal questions in the spec have been answered by a Cameroonian business lawyer, and the terms of use state that VentureBridge Global is not a party to any agreement.

---

## Open Decisions

Do not decide these in code. Ask, or check the spec (Section 14) for the current status.

- Whether a person's founder and investor accounts share one sign-in with a role switch, or are two separate sign-ins.
- What a founder sees on a request: only "verified investor", or also preferred deal type and typical amount. The recommendation is to show both, never the name.
- Whether unanswered requests expire, and after how many days. The recommendation is around 14.
- Whether there is a cap on open requests per investor.
- Whether staff attend meetings, and where meetings take place: a VentureBridge location or a public place.
- Whether listings expire or need renewal after inactivity.
- Whether a founder can edit a Live listing's summary, and whether an edit sends it back to review.
- At which onboarding step the bottom tab bar first appears for each role.
- Source-of-funds thresholds in FCFA.
- Minimum age: 20 or 21.
- Data retention periods.
- Email provider and hosting.
- The revenue model, decided after version 1.
