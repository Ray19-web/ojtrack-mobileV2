# OJTRACK mobile completion roadmap

## Purpose

This roadmap turns `ojtrack-app` from a visual Expo prototype into a secure, production-ready mobile client for OJTRACK. It is based on a comparison of:

### Current completion note — Phase 1 report and journal contracts

- Student and coordinator report-assignment reads and the shared `mobile_journal_workspace` response now validate the record fields consumed by their screens. Coordinator report sorting/filtering is preserved. `mobile_submit_monthly_report` also validates the snapshot and optional totals displayed by Student Compilations; other mutations, file uploads and other file-response fields remain unvalidated.

### Current completion note — Phase 2 profile safety

- The Profile screen displays only official student identifiers and initializes the contact field without sample values; unsupported address and avatar edits no longer report a local-only save.
- Contact-number update and current-password change use the existing protected Supabase paths. Profile field allowlists, avatar lifecycle, recovery, account-state/revocation policy and role authorization acceptance remain incomplete.

### Current completion note — Phase 1 dashboard contract

- `mobile_dashboard_workspace` now validates the supported role and fields consumed by the four dashboard screens. This is a narrow contract guard only; the Phase 1 requirement to validate all Supabase responses and mutation results remains incomplete.

### Current completion note — Phase 1 attendance contract

- `mobile_attendance_workspace` now validates the records, optional trainees, summary metrics and date fields consumed by Student Attendance and Supervisor Attendance. This is a narrow read-response guard only; other Supabase responses and mutation results remain outside coverage.

### Current completion note — file-download response contract

- Successful requirement-document and feature-file downloads now validate the non-empty `url` passed to `Linking.openURL` by requirement and company MOA screens. This does not validate upload responses or prove device-level file access.
- Upload-response validation is deferred: client upload results are ignored by their callers and no upload response schema is documented in this app. Obtain an authoritative endpoint/RPC contract or backend contract tests before adding a guard; validate only response fields the client actually consumes.

### Current completion note — requirement-review mutation contract

- The `mobile_review_requirement` result now validates the optional nullable boolean `onboarding_complete` flag consumed by ReviewDetail to select its approval confirmation. This is narrow client-side response validation; other mutation results and backend deployment/schema compatibility remain unverified.

### Current completion note — certificate-issuance mutation contract

- The `mobile_issue_certificate` result now validates the displayable `certificate_no` consumed by the Company issuance confirmation. Malformed successful responses are treated as ambiguous because issuance may already have completed; reopen Certificates before retrying. Backend deployment/schema compatibility and installed-device issuance remain unverified.

### Current completion note — monthly report snapshot mutation contract

- The `mobile_submit_monthly_report` result now requires the snapshot object consumed by Student Compilations and validates its displayed totals when present. Missing/null totals remain supported by existing display fallbacks; malformed successful responses direct the student to reopen Compilations before retrying. Backend deployment/schema compatibility and installed-device submission remain unverified.

### Current completion note — Phase 1 requirements review contracts

- The student `requirement_assignments` read validates the assignment, nested version and submission fields consumed by Student Tasks and Submission Detail. The coordinator requirement-review read validates the assignment, student and submission fields consumed by Reviews, including the latest-submission sort and queue filter. These are narrow response guards only; monthly snapshot submissions, file uploads and other file-response fields, mutations and other Supabase responses remain uncovered.

### Current completion note — Company operations

- **Company attendance:** implemented with the established idempotent Supabase bulk-clock command. It is ready for end-to-end testing in the development build with a Company account and active placement data.
- **Company evaluations:** implemented with the existing role-scoped evaluation workspace and final submission command. Server-defined scoring criteria, limits and submitted-record locking are now used by the mobile UI.
- **Company certificates:** implemented with the official eligibility workspace and permanent issue command. The Company app no longer uses locally saved templates, invented eligibility, or fabricated certificates.
- **Student certificates:** implemented as a read-only official certificate record view. Native PDF export remains explicitly unavailable instead of falsely reporting a download.
- **Student evaluations:** implemented as a read-only official results view with criteria-level scores and comments. PDF export remains explicitly unavailable.
- **Student reports:** implemented from the existing assigned-report records and private file upload/commit protocol. Requirements were already connected to their protected document path.
- **Student journal:** implemented with the official journal workspace and server revision-save command. Journal attachment upload remains explicitly unavailable.
- **Student dashboard:** no longer uses a local journal counter; its journal tile reads the official workspace summary.
- **Monthly compilations:** implemented as a server-generated attendance/journal evidence snapshot submission. PDF download remains intentionally unavailable.
- **Student navigation:** stale demo counts and unsupported PDF-download claims have been removed.
- **Coordinator reports:** the review queue and approve/return actions use scoped live report submissions and the established review command. Coordinator journal reviews remain outstanding.
- **Coordinator journals:** the review queue and approve/return actions now use official journal revisions and the established server review command.
- **Coordinator evaluation list:** now reads official form/version and dispatch data. Full server-backed authoring and sending remains outstanding.
- **Release evidence still required:** device validation of Time In, Time Out, duplicate command protection and the skipped-trainee result against the existing Supabase records.

- the operational PHP/MySQL website in `../../`;
- the earlier Expo/TypeScript/Supabase application in `../../mobile`; and
- this Expo/JavaScript application in `.`.

It is an implementation plan, not evidence that the items below are already present in `ojtrack-app`.

The current definitive comparison and installation-release gates are maintained in [WEB_TO_MOBILE_COMPLETION_PLAN.md](WEB_TO_MOBILE_COMPLETION_PLAN.md). When this roadmap and the completion plan differ, preserve the more conservative status until device and authorization acceptance provides new evidence.

## Audit snapshot

| Area | Website (`../../`) | Earlier mobile (`../../mobile`) | Current app (`.`) |
| --- | --- | --- | --- |
| Architecture | PHP 8 + MariaDB/MySQL server-rendered application | Expo Router + TypeScript + Supabase Auth/PostgreSQL/Storage | Expo + JavaScript UI prototype |
| Roles | Administrator, Coordinator, Company Supervisor, Student | The same four roles | The same four role interfaces |
| Data | Operational relational schema; web verification records 51 tables/views for a fresh install | Separate PostgreSQL schema, RLS, RPCs, private storage flows and staging imports | Static `src/data/*.js` records and temporary in-memory React state |
| Authentication | Session, role checks, remember-me tokens, reset tokens and server authorization | Supabase Auth, role lookup and session lifecycle | Demo credentials only; no real request, token, persistence or reset delivery |
| Screens/workflows | 43 role pages plus shared login, reset, downloads, certificates and APIs | 12 substantial native feature modules and many backend migrations/RPCs | Screens exist for all roles, but actions only change local UI or show a toast |
| Files | Private document storage, authorized downloads, public avatar/announcement/certificate asset categories | Private requirement/feature-file workflows and signed downloads | No picker, upload, download, storage, preview or sharing implementation |
| Verification | PHP/web regression and release checks are documented | Local database suites, lint/type checks and staged checks are documented; device/UAT work remains | No lint configuration, TypeScript, API contract checks, persistence tests or device acceptance suite |

### Important finding: do not create a third data system

The PHP website and older mobile app are **not synchronized**. The older mobile project uses Supabase PostgreSQL and has a point-in-time import history; the website remains on MySQL. The current app has no backend at all.

Before feature work, appoint one canonical production system:

1. **Recommended path: retain the PHP/MySQL website as the source of truth.** Add a versioned, authenticated JSON API to the existing PHP application and connect this Expo app to it. This preserves the currently documented website rules, records, files, permissions and operations.
2. **Alternative path: make Supabase canonical.** Finish, test and deploy the old mobile database work; migrate the website and all future writes to it. This is a platform migration, not a mobile-only task.

Do not dual-write PHP/MySQL and Supabase from the mobile app. It produces conflicts in attendance, reviews, files, account status and historical evidence.

### Approved architecture decision — 21 November 2026

**Supabase is the selected mobile backend.** Reuse and complete the established `../../mobile` Supabase project, including its Auth, RLS, migrations, private-storage controls and deployed RPC contracts. The current app must connect to that backend rather than create a PHP `/api/v1/` layer.

This does not automatically synchronize the PHP/MySQL website. Before production launch, define the website coexistence/cutover rule and prevent conflicting writes across the two systems. The immediate mobile implementation path is Supabase.

### Existing Supabase data rule — mandatory

Connect `ojtrack-app` to the **exact existing Supabase project and its existing data** already configured by `../../mobile`. Do not create another Supabase project, an empty replacement schema, synthetic accounts, a second bucket set, a reset, a fresh import, or a duplicate migration history for this app.

Before writing client code, verify the target using non-mutating checks only:

1. Read the existing mobile project's `EXPO_PUBLIC_SUPABASE_URL` and publishable key configuration without exposing the values in logs or documentation.
2. Confirm the target project identifier and migration history against `../../mobile/docs/STAGING_SETUP.md`.
3. Confirm the expected tables, RPCs, storage buckets and imported record counts using a read-only authenticated check.
4. Point this app's ignored local environment file at those same two public client values.
5. Do not run `setup-staging.sql`, bootstrap functions, bulk import scripts, destructive resets, migration rewrites or provisioning scripts against the populated project.

Any database migration, data import, account provisioning or destructive operation requires a separately documented change, an approved target environment, a backup/rollback plan and explicit authorization.

## What the current app already provides

The current app is a useful design and navigation foundation:

- login layout, role-specific tabs, stacked detail screens and Android Back handling;
- visual dashboards for students, coordinators, supervisors and administrators;
- local form validation and UI patterns for sheets, cards, lists, filters, search and toasts;
- a prototype of requirements, attendance, journals, reports, evaluations, certificates, announcements, messages, profile, administration and setup;
- mobile-safe login presentation, keyboard handling, entrance animation, draggable login sheet and branded assets.

These are **presentation components**, not completed business functions. `src/data/` is mock data and `AppContext` stores changes only in memory. Every reload, sign-out or fresh app start loses such changes.

## Function comparison and missing work

Legend: **Live** = backed by a real authoritative system; **Partial** = some implementation exists but needs deployment/acceptance; **Mock** = visual/local only; **Missing** = no implementation in this app.

| Capability | Website | Earlier mobile | Current app | Work required for current app |
| --- | --- | --- | --- | --- |
| Sign-in, account status and logout | Live | Partial/live staging | Mock | Real API sign-in, refresh/revocation, persistent secure session, status checks and logout |
| Remember me and password recovery | Live | Partial account lifecycle | Mock success message | Rotating refresh/session tokens, one-time reset request/confirm, rate limits and account recovery |
| Role authorization | Live server-side | RLS/RPC model | UI role selection only | Server-enforced scopes on every API request; do not trust client role values |
| Profile and avatar | Live | Partial/live staging | Mock local UI | Read/update endpoints, avatar upload, validation, signed image URLs and password change flow |
| Terms, programs, coordinators and companies | Live | Broadly implemented in old app, deployment/UAT dependent | Mock CRUD | Administrator APIs, transactions, archive/restore, active-term controls and audit log |
| Student roster, enrollment and placement | Live | Broadly implemented in old app | Mock CRUD | Pagination/filter APIs, assignment/transfer rules, status calculation and historical preservation |
| Onboarding and requirements | Live | Implemented with private document workflow, pending full acceptance | Partial: student requirement list, protected upload/download and revision history are live; onboarding and coordinator authoring/review remain pending | Complete coordinator authoring/review, onboarding gate, device acceptance and production release controls |
| Attendance/DTR | Live | Implemented but integrity/UAT must be confirmed | Mock records | Company time-in/out commands, server time, idempotency keys, timezone rules, totals and corrections policy |
| Journals and proof | Live | Partial/live staging | Mock editor/review | Daily journal revisions, proof uploads, review/return/approve, history and retention |
| Reports and monthly compilation | Live | Partial/live staging | Mock UI | Assignment/template APIs, revision-bound review, generated compilation PDF, submission evidence and authorized download |
| Evaluations | Live | Partial/live staging | Mock criteria/scoring | Versioned forms, dispatch, scoring, immutable published versions, results and PDF export |
| Certificates | Live | Partial/live staging | Mock preview | Eligibility check, template/issue workflow, frozen snapshot, generated PDF, share/download and access checks |
| Announcements | Live | Partial/live staging | Mock | Audience snapshot, attachments, pin/archive, recipient filtering, delivery/read state |
| Messaging | Live | Partial/live staging | Mock local conversation | Thread/contact authorization, pagination, send idempotency, receipts, polling/realtime and archive folders |
| Notifications | Live | Partial/live staging | Mock list | Server notifications, unread count, mark read/all read, safe deep links and optional push delivery |
| Activity/audit history | Live | Partial/live staging | Mock list | Immutable server audit events, filters, pagination and administrator read access |
| Documents/media | Live | Partial/live staging | Missing | File/image picker, upload protocol, server validation, private storage, previews, download/share and cleanup |
| Offline/error states | Website browser fallback only | Partial cached-profile/dashboard work | Missing | Connection detection, cached read-only data, retry UI and explicit no-offline-write policy for initial release |
| Accessibility and device behavior | Responsive web checks exist | QA plan exists | Basic labels only | Screen-reader labels, dynamic type, contrast, touch target, keyboard, Back and rotation acceptance |
| Build/release operations | Documented PHP deployment | EAS/APK notes exist | Missing | App IDs, signing, environment separation, crash reporting, privacy policy, store metadata and release pipeline |

## Target architecture

### Mobile client modules

Create these modules before porting individual screens:

```text
src/
  app/                    Expo Router route layouts and protected routes
  api/                    Typed HTTP client, endpoint modules and error mapping
  auth/                   Session restoration, secure tokens, login/recovery/logout
  data/                   Query cache, pagination, invalidation and offline read cache
  domain/                 Types and business-facing adapters by feature
  features/               Screens/forms grouped by product capability
  files/                  Picker, upload queue, download/share and preview helpers
  notifications/          In-app notifications, badges and optional push registration
  components/             Reusable visual components only
  theme/                  Tokens, typography and accessible styling
  test/                   Unit, API-contract and end-to-end helpers
```

Move from custom manual navigation to Expo Router, as already used by the older mobile app. Keep the current visual components where useful, but make data/state flow through feature hooks and API modules instead of `src/data/` and `usePersist`.

### Backend boundary

Connect the app to the existing Supabase project used by `../../mobile`. Reuse its authenticated RPC, RLS, Edge Function and private-storage patterns, but port only contracts confirmed deployed to the selected environment. Do not call PHP endpoints or duplicate business rules locally.

For any new Edge Function responses, use a consistent envelope:

```json
{
  "data": {},
  "meta": { "page": 1, "pageSize": 20, "nextCursor": null },
  "requestId": "..."
}
```

Errors should have a stable machine code, safe message and request ID. Never return PHP warnings, SQL errors, private file paths or authorization details.

### Authentication design

Use Supabase Auth with the existing role/profile checks and RLS/RPC authorization model. Store refresh/session material in Expo SecureStore, not plain AsyncStorage. Support:

- student-ID or email sign-in, matching website identity rules;
- active/inactive/archived account handling;
- device/session list and server-side revoke/logout;
- idle expiry matching the approved website policy;
- single-use, short-expiry password reset tokens and rate limiting;
- a distinct optional contact email versus sign-in identity;
- token rotation, password-change invalidation and compromised-device recovery.

## Required API surface

The exact URL names can change, but these capability groups are required. All list APIs need bounded pagination, filters and sort rules; all mutations need authorization, validation, audit logging and an idempotency key where retries could duplicate an action.

| Group | Required mobile operations |
| --- | --- |
| Auth | sign in, refresh/restore, sign out, current user, request reset, confirm reset, change password, revoke session |
| Shell | profile summary, dashboard by role, unread badges, notification list/read/all-read, app configuration/version |
| Profile | read profile, update allowed fields, avatar upload/remove, authorized image URL |
| Administration | accounts, students, coordinators, companies, programs, academic terms, assignments, placement/status changes, archive/restore, activity log |
| Requirements | templates and versions, assignments, student list/detail, upload intent/finalize, revisions, review/return/approve, authorized download |
| Attendance | trainee list, date/month DTR, explicit time-in/time-out, bulk action, correction request/history, authoritative totals |
| Journals | list/detail, create/edit revision, proof upload, submit, review/return/approve, history |
| Reports | templates/assignments, drafts/submissions, revision-bound review, monthly compilation generation/submission, PDF/download |
| Evaluations | form/version CRUD, criteria/rules, dispatch, company scoring, status/results, export/download |
| Certificates | eligibility, templates, issue, preview metadata, PDF generation/status and authorized download |
| Communications | announcement CRUD/audience/attachments, contacts, threads, messages, receipts, archive/unarchive, cursor pagination |
| Files | upload intent, chunk/complete if needed, validation result, authorized short-lived download URL, delete where permitted |

## Phased delivery plan

Each phase ends with a demo using non-production synthetic accounts and an acceptance checklist. Do not start a later data-writing phase until the previous phase's server authorization, transaction behavior and error states are verified.

### Phase 0 — Product and data decision

**Goal:** eliminate the PHP/MySQL versus Supabase ambiguity.

- Supabase is approved as the mobile backend. Document the website coexistence/cutover plan before production release.
- Name data owner, deployment owner, backup owner and UAT representatives for all four roles.
- Freeze the current web schema/API contract baseline and identify records that mobile may create or modify.
- Define mobile release scope: Android first, iOS, web preview, push notifications, offline access, biometric unlock and store distribution.
- Create a development, staging and production environment matrix; never point development builds at production by default.
- Write a data-retention, audit-retention, file-retention and privacy decision for student records.

**Exit criteria:** signed architecture decision record, environment inventory, endpoint ownership and approved initial release scope.

### Phase 1 — Engineering foundation

**Goal:** make the current app maintainable and safe to connect.

- Convert the current app to TypeScript and Expo Router.
- Preserve the existing design system while moving mock records behind typed repositories.
- Add environment validation (`API_BASE_URL`, public app configuration only) and ensure secrets never enter the bundle.
- Add SecureStore, typed fetch client, timeout/retry classification, query cache and loading/empty/error/retry components.
- Add logging/crash reporting with personally identifiable information redaction.
- Configure ESLint, TypeScript, formatting, unit tests, API-contract tests and CI.
- Replace hard-coded demo credentials and remove production-like mock actions from release builds.

**Exit criteria:** signed-out/startup/error shells work; CI runs lint, typecheck, unit tests and a bundle export; no API secrets or live records are bundled.

### Phase 2 — Identity, session and profile

**Goal:** real users can securely sign in and manage their own account basics.

- Implement API token/session endpoints and mobile session restoration.
- Connect Login, logout, account-status messaging, password reset and password change.
- Implement profile read/update and avatar upload with server field allowlists.
- Add session expiry/revocation behavior, offline sign-out behavior and account status refresh.
- Test student-ID login, staff email login, inactive accounts, reset expiry, repeated requests and logout on another device.

**Exit criteria:** four test users can complete secure sign-in/profile/logout/reset flows against staging; unauthorized role/API tests pass.

### Phase 3 — Administrator and academic foundation

**Goal:** administrators can establish valid OJT context without direct database edits.

- Port terms, programs, coordinators, companies, student profiles, enrollments and placements.
- Add active-term lifecycle and historical record protection.
- Add server-side roster search/filter/pagination, archive/restore and activity history.
- Define account provisioning/initial credential delivery; administrators must never handle reusable passwords in plain text.
- Implement administrator dashboard from server aggregates only.

**Exit criteria:** admin can create a complete synthetic academic setup and assigned student path; every mutation is audited and role-protected.

### Phase 4 — Onboarding, requirements and private files

**Goal:** students can complete a traceable, secure onboarding workflow.

- Implement requirement templates, versioning, assignment and due dates.
- Add document/image picker, preflight limits, resumable upload where needed and upload progress/cancel/retry.
- Reuse PHP-side file validation, random storage names, private storage and relationship checks.
- Implement submitted/returned/approved revisions with mandatory return remarks.
- Lock approved evidence and calculate onboarding completion only from applicable approved requirements.
- Provide authorized preview/download/share and file cleanup/recovery operations.

**Exit criteria:** cross-student file access is denied; interrupted/retried uploads cannot create duplicate approved evidence; two-role student/coordinator UAT passes.

### Phase 5 — Training records: attendance, journals and reports

**Goal:** make official training evidence reliable.

- Implement supervisor trainee lists, date/month attendance, explicit time-in/time-out and bulk attendance.
- Keep official timestamps server-owned or tightly policy-limited; never trust a client-supplied historical punch time.
- Require an idempotency key and explicit intended action for attendance retries.
- Implement journal revisions, proof attachments, submit/review/return/approve and immutable approved evidence.
- Implement report templates/assignments, narrative/attachment revisions and revision-bound approval.
- Implement monthly DTR/journal compilation generation, evidence snapshot, coordinator submission and PDF download.

**Exit criteria:** time-zone boundary, retry, concurrent review and transfer-history tests pass; official hours match website calculations.

### Phase 6 — Evaluations, certificates and completion

**Goal:** complete the academic assessment and graduation evidence flow.

- Implement versioned evaluation forms, sections, criteria, scoring rules and publishing locks.
- Dispatch forms only to eligible companies/trainees; score and submit with idempotency.
- Show student/coordinator results with the same scoring boundary rules as the website.
- Implement certificate eligibility, template/version control, signature/logo files, issuance audit and frozen certificate snapshot.
- Generate accessible PDF certificates and evaluation reports server-side or through an approved controlled service; enable native share/download.

**Exit criteria:** scoring, versioning and certificate immutability tests pass; generated documents are accessible only to authorized users.

### Phase 7 — Communications and engagement

**Goal:** deliver role-scoped communications without data leakage.

- Implement announcements, recipient snapshots, pins, archive/restore and authorized attachments.
- Implement eligible contacts, direct/group threads, message cursor pagination, send idempotency, receipts/read state and archive folders.
- Implement in-app notifications, unread badges and safe deep links.
- Add bounded polling first; add push notifications only after in-app workflows are stable.
- For push: obtain consent, register device tokens, protect token lifecycle, support opt-out and do not put sensitive content in lock-screen payloads.

**Exit criteria:** multi-account isolation, unread counts, retry behavior, background/foreground refresh and revocation tests pass.

### Phase 8 — Offline resilience, accessibility and performance

**Goal:** make real-device usage dependable.

- Cache a minimal read-only profile/dashboard view with expiry and clearly visible offline state.
- Start with no offline writes or queued submissions unless a conflict-resolution design is approved.
- Add large-list pagination, image resizing, upload progress, cancellation, memory limits and slow-network states.
- Verify keyboard avoidance, small screens, tablets, landscape, Android Back, safe areas and touch targets.
- Verify screen-reader labels/order, dynamic font scaling, contrast and reduced-motion behavior.

**Exit criteria:** device matrix and network-failure matrix pass on supported Android/iOS versions.

### Phase 9 — Security, operations and release

**Goal:** produce a supportable institutional release.

- Threat-model mobile tokens, APIs, files, guessed IDs, stale requests, replay, deep links and device loss.
- Add request rate limits, audit events, monitoring, backup/restore rehearsal and incident/runbook documentation.
- Complete dependency review and SDK-compatible upgrades.
- Configure Android/iOS identifiers, institutional ownership, signing keys, store listing, privacy policy, data-safety forms and support channel.
- Produce internal signed builds, perform four-role UAT and require release approval.
- Deploy progressively with rollback criteria and post-release monitoring.

**Exit criteria:** signed build, UAT evidence, restore test, penetration/security review scope, release checklist and rollback plan are approved.

## Reuse guidance for the earlier mobile project

The old `../../mobile` project is valuable reference material, but it must not be copied blindly:

- Reuse its SRS, QA matrix, account-lifecycle research, file workflow, migration lessons, offline/error states and device test scenarios.
- Reuse UI ideas and feature decomposition after adapting them to the current design.
- Reuse its Supabase client design, generated types, migrations and RPC contracts only after verifying they are deployed, authorized and current in the selected Supabase environment.
- Treat its documented staging state cautiously: several documents record migrations/features as local or pending hosted deployment, while later progress notes record further changes. Verify every claimed behavior against the selected staging backend before reuse.
- Its documented backend risks remain relevant: server-owned attendance time, idempotent attendance actions, revision-bound report review, safe profile/sign-in email lifecycle, and no sample data displayed after failed live fetches.

## Data and file rules that must not change

- Attendance-derived hours are authoritative; journal hours are not attendance credit.
- Approved requirements, reports, journal revisions, evaluations and issued certificates retain immutable historical evidence.
- Every file download checks the requesting account's relationship to the record at request time.
- Private evidence stays outside a public web path/object URL; previews/downloads use short-lived, authorized access.
- Active-term, placement and coordinator history must remain traceable after reassignment.
- Client-side hiding is never authorization. The API owns permissions and validation.
- Do not ship service credentials, database passwords, long-lived document URLs or real demo accounts in the app.

## Test plan required per feature

Every feature phase should add all applicable tests:

1. Unit tests for validation, formatters, state transitions and error mapping.
2. API contract tests for normal, unauthorized, foreign-record, archived, inactive, stale and invalid-input cases.
3. Transaction/retry tests for uploads, attendance punches, reviews, messages and any idempotent mutation.
4. Integration tests using synthetic accounts for all four roles and at least two identities where sharing/isolation matters.
5. Physical Android and iOS acceptance: keyboard, camera/files, download/share, back navigation, rotation, slow network and interrupted requests.
6. Accessibility checks: screen reader, dynamic type, contrast and keyboard/focus order on web.
7. Security checks: token revoke, guessed IDs, expired downloads, CSRF/session behavior where applicable, rate limits and secret scanning.
8. Regression checks against the website rules and representative data, without modifying production records.

## Definition of done

A screen is not complete because it renders. It is complete only when:

- it reads authoritative, role-authorized data;
- mutations are server-validated, audited and safely retryable where needed;
- loading, empty, offline and failure states are explicit and do not show stale mock data;
- files, totals and status transitions follow the same domain rules as the website;
- tests cover authorization, failure and concurrency paths;
- it passes real-device accessibility and keyboard acceptance; and
- product owner UAT accepts the full workflow for the affected roles.

## Immediate next actions

1. Confirm the selected Supabase project's migration history, deployed RPCs, storage buckets and RLS policies.
2. Port the old app's secure Supabase client, environment validation and typed contracts into this app without copying secrets.
3. Implement Phase 2 authentication/profile against the selected staging environment, then conduct a four-role sign-in UAT.
4. Continue in vertical workflows: requirements first, then attendance/journals/reports, rather than wiring every screen to partial mock endpoints.

## Roadmap status and documentation rule

| Item | Status | Evidence / next requirement |
| --- | --- | --- |
| Visual UI foundation | In progress | Role screens, navigation, forms, login interactions and branding exist. Connected screens no longer fall back to sample records while official Supabase data loads; unconnected actions are explicitly marked unavailable. Remaining prototype modules still need their server workflows before release. |
| Phase 0 — product and data decision | Complete | Supabase was selected on 21 November 2026. Website coexistence/cutover remains a production-release decision. |
| Phase 1 — engineering foundation | In progress | Existing Supabase project passed read-only boundary checks; the app has secure native session storage, a shared Supabase boundary, an OJTRACK native opening splash, clean full-project lint, Android export, linked EAS development/preview/production build profiles, Android ID `com.xraymun.ojtrackapp` and a queued internal development build. Runtime guards cover `mobile_me`, consumed profile/dashboard/notifications/announcements/messages/attendance fields, student/coordinator requirements/reports and journal fields, announcement-creation ID, requirement-review confirmation flag, certificate-issuance number, and monthly snapshot submission result. Validation of other Supabase responses and mutation results, broader typed contracts, query/error infrastructure and installed-device acceptance remain. |
| Administrator vertical | In progress — Phase E | `ADMIN_MOBILE_PARITY_PLAN.md` records the web comparison, existing Supabase contracts and five gated delivery phases. Activity Log plus Accounts, Students and Setup use protected existing Supabase data without demo fallbacks. Single/bulk account actions, protected account provisioning, academic-term actions, Program/Coordinator/Company management, existing-student profile/assignment/archive/restore, and announcement creation/editing use existing confirmed server contracts; all require final consolidated acceptance before release. Student mutations now remain disabled until official admin options load, with a visible retry on failure; student provisioning locally validates optional email and positive required hours, and existing-student assignment edits reject invalid required hours before the protected request. The shared sheets now provide animated, keyboard-safe modal behavior, and student details no longer bypass RLS with a direct users-table read. Approved disposable-account provisioning, one-time-code, authorization, duplicate-identity, validation, audit and placement-history acceptance remains outstanding. Company MOA and announcement attachment workflows remain disabled. |
| Phase 2 — identity, session and profile | In progress | Real sign-in, role validation, local sign-out, secure session restoration, contact-number update and reauthenticated password change are implemented. Password recovery, four-role device UAT and unauthorized-role checks remain. |
| Phase 4 — onboarding, requirements and private files | In progress | Student assignment, protected upload/download, file validation and revision history are live. Coordinators can manage their own requirement library (add/version/archive), assign it to eligible students, and review the latest submission through existing authorized server actions. Two-role device UAT remains. |
| Phases 3 and 5–9 | Not started | Begin only once the preceding phase's server authorization, error and device acceptance criteria are met; record each implementation and verification. |

Every future code, asset, dependency, configuration, API or schema modification must be documented in [CHANGELOG.md](CHANGELOG.md) in the same change set. Update this status table whenever a phase or milestone changes. Each entry must state what changed, why, affected modules, verification performed, known limitations and any migration/release action required.
