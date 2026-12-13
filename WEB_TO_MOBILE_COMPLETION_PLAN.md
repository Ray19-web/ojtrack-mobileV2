# OJTRACK web-to-mobile completion plan

**Audit date:** 1 December 2026 (Asia/Singapore)  
**Mobile target:** `ojtrack-app` (this folder)  
**Web reference:** `../../` PHP/MySQL OJTRACK application  
**Earlier mobile reference:** `../../mobile` Expo/TypeScript/Supabase application

## Executive decision

This Expo app is **not ready to install for real institutional users yet**. It can be installed as an internal development build for visual and controlled workflow testing, but it must not be presented as a complete replacement for the web application.

The approved mobile backend is the **existing populated Supabase project used by `../../mobile`**. The PHP/MySQL website and Supabase are separate systems. Do not create a second Supabase project, reset/import data, replay setup migrations, or dual-write to PHP and Supabase. Before production, the project owner must choose and document one of these website coexistence rules:

1. Supabase becomes the authoritative mobile/production system and the website is retired or read-only;
2. the website stays authoritative and a controlled synchronization/cutover service is delivered; or
3. the two systems remain explicitly separate, with different users/records and no shared-write claim.

Until that decision is signed off, neither system may claim to show the other system’s latest records.

## Audit boundary and evidence

This comparison used recursive source inventories and the operational documentation—not a claim that every screen was manually exercised.

| Evidence area | Count / source | What it establishes |
| --- | --- | --- |
| PHP web source | 236 PHP files, 52 role pages, 4 API endpoints, 18 service classes | The current web capability scope and role workflows |
| Web data/test layer | 33 SQL migrations and 37 PHP regression tests | The authoritative business rules, file/storage rules and web release expectations |
| Earlier mobile | 12 native feature modules, 101 declared `mobile_*` database contracts, QA/SRS/coverage documents | The existing Supabase design and reusable server contracts |
| Current Expo app | 50 JSX screens, 6 static data modules, 2 Supabase client modules | What is shown now and which flows are truly connected |
| Current release evidence | Android bundle export succeeds; full `npm run lint` now passes with no errors or warnings; connected screens do not substitute sample records after sign-in | The JavaScript bundle can be created, not that business workflows or release quality are accepted |

Important limitations of this audit:

- Source inventory does not prove migrations/RPCs are deployed to the selected Supabase project.
- No real account, real document, or institutional record was changed by this audit.
- Device, accessibility, slow-network, concurrent-user, and cross-role acceptance remains required even for already connected features.

### Quality baseline verified on 1 December 2026

The audit initially found 10 full-project lint errors and 1 warning. They were fixed without changing any database or Supabase data:

- list pagination resets now occur only when a user changes search/filter/sort controls;
- the login drag animation no longer reads a render-time ref;
- the Profile contact prefill effect declares its setter dependency; and
- full `npm run lint` now passes with no errors or warnings.

### Narrow report and journal contract coverage — 2 December 2026

The student and coordinator `report_assignments` reads now validate assignment, nested template, submission and consumed student-relationship fields; the coordinator parser still sorts submissions newest-first and filters to assignments whose latest submission is `submitted`. The `mobile_journal_workspace` response validates the required entries list, entry identity/date/activity/status, optional display/review fields, claimed minutes, submitted revision identity, revision history and the student dashboard's pending summary count. Empty lists, nullable optional fields and unrelated properties remain supported. Malformed successful reads now reach existing error states rather than becoming an empty success or reaching rendering with invalid values. The `mobile_submit_monthly_report` result also requires the snapshot displayed by Student Compilations and validates its optional totals when present; malformed confirmation directs the student to reopen Compilations before retrying. Report/journal mutations, file uploads, other file-response fields and backend deployment/schema compatibility remain unvalidated.

### Narrow announcement creation mutation coverage — 2 December 2026

The `mobile_create_announcement` result now validates the announcement ID consumed by the shared screen's attachment flow. Valid result fields and RPC error behavior are preserved; other mutation results, upload responses, other file-response fields, backend deployment/schema compatibility and the rest of Phase 1 response validation remain uncovered.

### Narrow file-download response coverage — 2 December 2026

Successful requirement-document and feature-file downloads now validate the non-empty `url` consumed by screens opening private attachments and company MOA files. Extra response fields, upload responses and existing HTTP/RPC error behavior are preserved. This does not establish backend deployment/schema compatibility or device-level file access; other mutation results, upload responses and remaining file-response fields are unvalidated.

### Upload response validation deferred — 2 December 2026

The mobile upload callers do not consume response-body fields: requirement submissions await the upload and ignore its result, feature-file uploads discard the upload result before committing, and announcement attachment flow ignores both upload and attach results. No upload response schema is documented in this app, so a response guard or deterministic shape test would be speculative. Obtain an authoritative endpoint/RPC contract or backend contract tests before implementing validation, and then cover only fields consumed by the client.

### Narrow requirement-review mutation coverage — 2 December 2026

The `mobile_review_requirement` result now validates the optional nullable boolean `onboarding_complete` flag consumed by ReviewDetail to choose its approval confirmation. Missing/null values and unrelated result fields remain supported, and RPC errors retain their existing handling. Other mutation results, including report/journal reviews and upload/commit responses, remain outside this narrow guard; backend deployment/schema compatibility is not established.

### Narrow certificate-issuance mutation coverage — 2 December 2026

The `mobile_issue_certificate` result now validates the displayable `certificate_no` consumed by the Company issuance confirmation while preserving unrelated fields and RPC errors. A malformed successful response is an ambiguous confirmation because issuance may already have completed; the screen asks the user to reopen Certificates before retrying. Certificate workspace fields, backend deployment/schema compatibility and installed-device issuance remain unvalidated.

### Narrow dashboard contract coverage — 2 December 2026

The `mobile_dashboard_workspace` response now has a dependency-free runtime guard for the supported role and the fields read by the four dashboard screens: student hour/progress values; company name, trainee rows and summary counts; coordinator term, student-hour rows and summary counts; and administrator status summaries, recent activity and analytics. Optional consumed fields and unrelated properties remain allowed. Invalid responses reach the existing generic dashboard error notice rather than a demo-data fallback. This does not establish backend deployment/schema compatibility or complete Phase 1 validation: all other Supabase responses and mutation results remain outside this guard.

### Narrow attendance contract coverage — 2 December 2026

The `mobile_attendance_workspace` response now validates the fields consumed by Student Attendance and Supervisor Attendance: the required records list and its dates, presence indicators, hours, credited minutes and student IDs; optional trainee rows and the displayed/selected trainee fields; optional period summary metrics; and the workspace date. Optional/nullable consumed fields and unrelated properties remain allowed. Malformed responses reach the existing attendance error notice; this does not establish backend deployment/schema compatibility or complete Phase 1 validation, and other Supabase responses and mutation results remain outside these narrow guards.

### Narrow announcement feed contract coverage — 2 December 2026

The `mobile_announcements_workspace` response now validates the feed and fields consumed by the shared Announcements screen: announcement ID, title, body, creation date, active state, and optional author/audience labels. An invalid response reaches the existing announcement error notice instead of being presented as an empty feed. This does not establish backend deployment/schema compatibility, validate mutation results, or complete Phase 1 response validation.

### Narrow student requirements contract coverage — 2 December 2026

The student `requirement_assignments` query now validates assignment IDs/status, optional deadline/note, nested version title/instructions/description, and submission IDs/version/status/review notes/attachment IDs consumed by Student Tasks and Submission Detail. Empty lists and nullable optional fields remain valid; malformed successful results use the existing requirements error state rather than rendering malformed content or becoming an empty success. Coordinator requirement-review reads, monthly snapshot results, file uploads and other file-response fields, mutations, backend deployment/schema compatibility and the rest of Phase 1 response validation remain uncovered.

### Narrow coordinator requirement-review contract coverage — 2 December 2026

The coordinator `requirement_assignments` review read now validates the assignment IDs, optional title and student relationship fields, and submission IDs, version numbers, statuses, timestamps, review notes and attachment metadata consumed by Reviews. Valid results are still sorted newest-first and filtered to assignments whose latest submission is attached and submitted. Malformed successful results now reach the existing requirements error state rather than becoming an empty queue. Mutations, protected file endpoint responses, backend deployment/schema compatibility and the rest of Phase 1 response validation remain uncovered.

## Status legend

- **Live partial** — this app calls an existing Supabase service, but not all web behavior and acceptance are complete.
- **Prototype** — a screen exists, but data/action is from `src/data`, in-memory state, or a success toast rather than an authorized server operation.
- **Missing** — no usable mobile workflow exists.
- **Decision required** — a product/security policy must be approved before implementation.

## Full web-to-current-app comparison

| Web capability | Web implementation evidence | Current Expo state | Required work before release |
| --- | --- | --- | --- |
| Authentication and account state | `login.php`, `forgot-password.php`, `reset-password.php`, `config/auth.php` | **Live partial** — Supabase password sign-in, student-ID alias, role check, local sign-out and secure native session storage | Recovery/setup-code flow, inactive/archived/revoked handling acceptance, idle/foreground expiry, four-role login and sign-out UAT |
| Splash, app shell and navigation | Shared PHP layouts, responsive router | **Partial** — branded native splash, tabs, stack navigation, Android Back handling | Replace custom navigation with a supported routing plan or fully document/test it; deep links, allowed-route guard, drawer/shell parity, loading/retry shells |
| Profile and password | Four role profile pages, avatar upload, password update | **Live partial** — profile workspace, contact number update and current-password change; unsupported address/avatar edits no longer imply a save | Allowed name/contact fields by role, private avatar upload/remove/download, recovery path, server error mapping, device acceptance |
| Role dashboards | `*/dashboard.php`, dashboard components | **Live partial** — role dashboard workspace is read for key metrics | Remove remaining mock cards/quick actions, pull-to-refresh/cache/error states, exact status definitions, visual role acceptance |
| Academic terms | `admin/academic-terms.php` | **Prototype** | Read/list/create draft/activate/rollover, term history and role-protected audit actions |
| Programs | `admin/programs.php` | **Prototype** | Live CRUD/status/archive, counts, pagination/filtering, protected bulk actions |
| Accounts and archive/restore | `admin/users.php`, `admin/archived-users.php` | **Prototype** | Authorized lists/search/filter/pagination, provisioning/recovery, status/archive/restore, self-protection and audit acceptance |
| Students, coordinators, companies | `admin/students.php`, `admin/coordinators.php`, `admin/companies.php` | **Prototype** | Live roster/profile management, structured names, validation, provisioned credentials, placement/context history, archive/restore |
| Student assignments and placements | `admin/assignments.php`, coordinator assignment service | **Prototype** | Active-term enrollment, company/coordinator assignment, start/end dates, hours/status changes, transfer-history and audit actions |
| Administrator oversight | `admin/attendance.php`, `admin/evaluations.php`, `admin/certificates.php`, `admin/activity.php` | **Prototype** | Read-only records, filters, authorized PDF downloads, Activity Log search/filter/pagination |
| Requirements library | `coordinator/requirements.php` | **Live partial** — coordinator template list/add/versioned edit/archive/assign is wired to existing RPCs | Assignment refresh/error states, batch review policy, pagination/search, deployed-RPC verification and coordinator device UAT |
| Requirement submission/review | `student/requirements.php`, coordinator review flow | **Live partial** — list, protected upload/download, revision history, coordinator approve/return are connected | Upload progress/cancel/retry, multiple-file parity, interrupted retry test, document preview/share, student/coordinator device UAT |
| Onboarding gate | `student/onboarding.php`, web auth gate | **Not released** — the client no longer presents sample onboarding tasks or a false-save form; onboarding completion and the server route gate remain unimplemented | Implement the server-backed onboarding gate, live progress and required information fields with loading/error/completion states |
| Attendance/DTR | student, company and coordinator attendance pages; DTR PDF service | **Live read-only partial** — student attendance workspace displays live records | Company clock-in/out/bulk attendance, coordinator/admin monitoring, correction policy, month/date filters, DTR PDF/share and time-zone/concurrency UAT |
| Daily journals | `student/journal.php`, `coordinator/monitoring.php` | **Live read-only partial** — student entries/status/remarks load | Create/edit/resubmit revision, image proofs, coordinator review/bulk review, history/download, web deletion-policy decision, device uploader tests |
| Reports and monthly compilation | student/coordinator reports pages, monthly PDF service | **Prototype** | Template/assignment, narrative revision, attachment upload, coordinator review, monthly evidence snapshot/PDF/download/submission |
| Evaluations | coordinator form builder, company scoring, student result view, evaluation PDF service | **Prototype** | Form/version/section/criterion/rules, publish/dispatch, company scoring/submission, result review, PDF export and cross-role test |
| Certificates | company certificate, student certificate, admin oversight | **Prototype** | Eligibility, template/signature/logo files, issuance snapshot/number, authorized preview/PDF/share, admin read-only oversight |
| MOA management | admin/coordinator/company MOA pages and documents | **Missing** | Draft, participant scoping, multi-file upload, submit/review/approve/archive/renewal link, private downloads and audit history |
| Announcements | all role announcement pages and attachments | **Live partial** — role feed loads; administrator/coordinator authoring, editing and archive actions use existing RPCs | Pin/expiry parity, private attachment upload/download acceptance, recipient snapshot behavior, device UAT |
| Messages | `api/messages.php`, four role message pages | **Live read-only partial** — inbox/threads load | Eligible contacts, create thread, send/retry, message pagination, receipts, archive/restore, deep links, two-device/background UAT |
| Notifications | `api/notifications.php`, header/live toast behavior | **Live partial** — list and mark-one-read | Mark-all-read, unread shell badge, server-safe routing/deep links, notification clear retention decision, optional push-token lifecycle |
| Files and media | upload/storage services, `download.php`, private document rules | **Partial** — requirements only | Reusable private-file layer for reports, journals, announcements, avatars, certificates and MOA; server validation, progress/retry, download/share, orphan cleanup acceptance |
| Accessibility and mobile behavior | web responsive/accessibility conventions | **Partial** — basic labels and keyboard work in selected screens | Screen-reader order/labels, Dynamic Type, contrast, 44px targets, safe areas, rotation, tablets, Android Back, reduced-motion and keyboard acceptance |
| Security and operations | PHP middleware, CSRF, storage/service layers, deployment docs | **Partial** | Supabase RLS/RPC deployment verification, contract types, rate limits, audit review, backup/restore, privacy/retention policy, crash/error monitoring, incident runbook |
| Build, signing and installation | PHP release builder; earlier mobile APK/EAS docs | **Partial** — Android bundles export and splash config exists | Expo development build, institution-owned Android package/signing, EAS profiles/environment separation, signed internal APK, store metadata, release/pilot process |

## Current app modules that must stop using prototype data

The following current screens still import `src/data/*` records. They must not be represented as complete or authoritative until migrated to role-scoped Supabase contracts:

- **Administrator:** Activity Log, Accounts, Students, Setup, Student Edit, Programs, Coordinators, Companies, Terms, placements/assignments and administrator management sheets.
- **Coordinator:** Students/profile, reports, evaluations, report assignment, evaluation form builder/results and journal workflows. The Requirements tab is the current exception: core library, assignment and review operations are connected.
- **Company/Supervisor:** trainees, attendance actions, evaluations, certificates, certificate template/preview/issuance and trainee detail.
- **Student:** onboarding, reports/compilations, evaluations, certificates and most dashboard cards. Requirements are connected; attendance and journals currently read live data only.
- **Shared:** profile field coverage/avatar, announcement authoring, message composition/chat history, notification routing/badges, file operations beyond requirements.

The current static data modules (`src/data/accounts.js`, `admin.js`, `coordinator.js`, `shared.js`, `student.js`, `supervisor.js`) are acceptable only for isolated visual development. They must be removed from authenticated release paths before pilot approval.

## Required release phases

Each phase has a hard exit gate. Do not mark it complete because a screen renders.

### Phase 0 — Governance and environment decision

**Goal:** prevent conflicting systems and unsafe data changes.

- [ ] Approve the PHP/MySQL ↔ Supabase coexistence/cutover rule.
- [ ] Name the data owner, Supabase owner, signing-key owner, backup owner and one UAT representative for each role.
- [ ] Confirm development, staging and production Supabase project IDs, migration ledger, buckets, RLS policies and deployed Edge Functions using read-only checks.
- [ ] Confirm authoritative timezone, file retention, audit retention, recovery process and privacy/support contacts.
- [ ] Freeze the initial release scope: Android-only/internal pilot or public Android/iOS; decide whether push and offline writes are in scope.

**Exit gate:** signed decisions and a non-production environment matrix. No database reset/import/migration action happens as part of this phase.

### Phase 1 — Engineering baseline and release quality

**Goal:** make every later change testable and maintainable.

- [x] Resolve all full-project ESLint errors (not just changed-file lint).
- [ ] Add TypeScript or documented runtime schema validation for every Supabase response and mutation. Current runtime coverage validates `mobile_me` as a non-array object with a supported own `role`; consumed `mobile_profile_workspace` fields (optional nullable strings for contact/email/identity/program/coordinator/company/year/department fields; optional nullable strings or finite numbers for required hours/trainee count); role-specific `mobile_dashboard_workspace` fields; `mobile_notifications_workspace` items and consumed row fields; `mobile_announcements_workspace` feed rows and fields consumed by the shared screen; the `id` returned by `mobile_create_announcement` and consumed by the attachment flow; the displayable `certificate_no` returned by `mobile_issue_certificate` and consumed by the Company issuance confirmation; the optional nullable `onboarding_complete` flag returned by `mobile_review_requirement`; messaging contracts for `mobile_threads_workspace`, `mobile_message_contacts`, `mobile_message_page`, `mobile_message_receipts` and the `thread_id` from `mobile_open_thread_once`; fields consumed from `mobile_attendance_workspace` by Student and Supervisor Attendance (records, optional trainees, summary metrics and date); student `requirement_assignments` fields consumed by Student Tasks and Submission Detail (assignment identity/status, optional deadline/note, nested version labels/instructions, and submission identity/version/status/review/attachment fields); student/coordinator `report_assignments` fields consumed by Student Tasks and Coordinator Reviews (assignment identity/status, nested template labels/instructions, submission identity/version/status/narrative/review/timestamp/attachment fields, and optional student labels); and `mobile_journal_workspace` fields consumed by Student Journal, Coordinator Reviews and StudentHome (entry identity/date/activity/status, optional claimed minutes/display/review fields, submitted revision identity, revision history and summary pending count). These guards cover only fields consumed by their current screens. Invalid responses reach existing error surfaces rather than fabricated empty success data. Profile save remains disabled on invalid profile data; session restoration signs out on invalid `mobile_me` without a visible message. Monthly report snapshot submission results, all other responses/mutation results and fields outside these guards remain uncovered.
- [ ] Add an API/repository layer, centralized error mapping, bounded retry/timeout and loading/empty/offline/retry components.
- [ ] Add unit tests, contract tests and CI for lint, validation and Android bundle export. CI now runs the existing Node regression tests, lint and Android bundle export; response-contract validation and broader unit/contract coverage remain.
- [ ] Add telemetry/crash reporting with personally identifiable information redaction.
- [ ] Remove or visibly isolate all release-path mock data.
- [ ] Finish native development build setup and test the configured splash on an installed app. The EAS project, Android app ID and managed signing key are configured; the first internal development build is queued as of 1 December 2026.

**Exit gate:** clean full-project lint, automated bundle, no live workflow silently falls back to mock data, signed internal development build opens reliably.

### Phase 2 — Authentication, authorization and profile completion

**Goal:** make a user’s identity and session safe before allowing more writes.

- [ ] Add password recovery/setup-code redemption consistent with institutional policy, including students without email.
- [ ] Verify disabled, archived, revoked and role-mismatched account behavior in the real selected backend.
- [ ] Complete profile fields, avatar lifecycle and allowed-field validation for all roles.
- [ ] Add global sign-out/revocation behavior if required by policy.
- [ ] Perform positive and negative authorization tests with two identities per role where scopes can overlap.

**Exit gate:** four-role sign-in/profile/sign-out/recovery UAT passes on installed Android builds.

### Phase 3 — Administrator and academic foundation

**Goal:** let authorized administrators create a valid OJT context without direct database work.

- [ ] Port terms, programs, account lifecycle, student/coordinator/company management.
- [ ] Port enrollment, placement, coordinator assignment and historical transfer/status records.
- [ ] Port filters, pagination, archive/restore and activity log.
- [ ] Validate every mutation has a server authorization check, audit event, duplicate-safe retry behavior and usable error state.

**Exit gate:** an administrator can build a synthetic academic term, provision all roles, assign a student and audit the resulting changes.

### Phase 4 — Requirements, onboarding and private document evidence

**Goal:** finish the first end-to-end student/coordinator evidence workflow.

Already connected: requirement library/assignment, student upload/download/history, coordinator review, server return-feedback and onboarding calculation.

- [ ] Replace prototype onboarding screen with server-enforced onboarding progress/gate.
- [ ] Add multiple-file support, upload progress/cancel/retry and device provider/camera acceptance.
- [ ] Add file preview/share and explicit expired-download/retry feedback.
- [ ] Confirm coordinator bulk-review policy before building it; do not add it merely because the web source has a button.
- [ ] Run interrupted upload, stale-review, foreign-record and approval-lock tests using synthetic accounts.

**Exit gate:** student/coordinator two-role device UAT, private-file isolation tests and onboarding restriction acceptance pass.

### Phase 5 — Attendance, journals and reports

**Goal:** make official training records reliable.

- [ ] Implement company single/bulk AM/PM attendance actions with server-owned time and idempotency.
- [ ] Implement coordinator/admin attendance monitoring and the DTR PDF/download/share workflow.
- [ ] Implement journal revision, proof file upload, submit/review/return/approve and history.
- [ ] Decide whether students may delete unreviewed journals; document the audit behavior.
- [ ] Implement report templates, assignments, submissions, review and monthly compilation/snapshot/PDF workflow.
- [ ] Test timezone boundaries, active-term/placement checks, concurrent punches/reviews and retry behavior.

**Exit gate:** official hours match web calculations and all three role workflows pass real-device tests.

### Phase 6 — Evaluations, certificates and MOA

**Goal:** complete formal assessment, completion and partnership evidence.

- [ ] Implement coordinator evaluation form versioning, criteria/rules and publishing locks.
- [ ] Implement company request scoring/submission and student/coordinator result views.
- [ ] Implement certificate eligibility, template files, issuance snapshot, PDF/share and administrator oversight.
- [ ] Implement the currently missing MOA lifecycle for coordinator, company and administrator roles.
- [ ] Test immutable published/issued records, scoring boundaries, duplicate submissions and authorized document access.

**Exit gate:** synthetic end-to-end completion path produces authorized, correct evaluation and certificate evidence; MOA access is role-scoped.

### Phase 7 — Communications and notifications

**Goal:** make communication reliable without data leakage.

- [ ] Implement announcement authoring, recipient scope, attachments, pin/archive/restore and expiry.
- [ ] Implement contact authorization, conversation creation, send/retry, history pagination, receipts and member archive/restore.
- [ ] Implement notification badges, mark-all-read and role-safe destinations.
- [ ] Decide whether notification clearing permanently deletes records; document retention.
- [ ] Decide whether OS push notifications are required. If yes, add consent, token lifecycle, opt-out and no-sensitive-content policy.

**Exit gate:** two-device conversation tests and all-role announcement/notification access tests pass.

### Phase 8 — Device, accessibility, offline and performance acceptance

**Goal:** make the completed workflows dependable on real devices.

- [ ] Cache only approved read-only data with expiry and an obvious offline indicator; no offline writes without an approved conflict design.
- [ ] Test 320×740, 390×844, tablet portrait, landscape, enlarged text, Android Back, keyboard, safe area and rotation.
- [ ] Test TalkBack/VoiceOver labels/order, contrast and target sizes.
- [ ] Test slow/offline network, canceled file picker, denied permissions, resume after backgrounding, download/share and large lists/files.

**Exit gate:** documented Android device matrix and network-failure matrix pass.

### Phase 9 — Security, release and installation

**Goal:** create an installable institution-owned release.

- [ ] Review Supabase RLS, RPC grants, Edge Functions, signed URL expiry, object cleanup, audit events and rate limits.
- [ ] Rehearse database/object backup and restore with named owners and rollback timing.
- [ ] Complete privacy policy, data-safety disclosure, retention policy, support route and incident runbook.
- [x] Configure Android package identity, EAS owner, keystore/signing custody and build profiles. The first internal development build is queued; environment separation still needs its release-policy decision.
- [ ] Create a signed internal Android APK/AAB, install it on pilot devices and verify the native splash (not Expo Go).
- [ ] Run four-role UAT with only approved pilot records, record defects and obtain release approval.

**Exit gate:** all required UAT evidence, signed build, restore rehearsal and release approval are attached to the release record.

## Install readiness gates

| Install level | Allowed when | Not allowed to claim |
| --- | --- | --- |
| Expo Go preview | UI/testing only | Native splash, native permission behavior, production security or complete workflows |
| Development build | Phase 1 baseline plus the relevant feature’s synthetic test plan | Production readiness or institutional-wide use |
| Internal pilot APK | Phases 1–8 passed for the pilot scope, signed build, backup/support owners named | Store/public launch unless Phase 9 is complete |
| Production release | All Phase 9 exit criteria passed and coexistence/cutover decision approved | None; this is the first level suitable for real operational use |

## Required test matrix

Every connected workflow needs the following evidence before the corresponding phase can close:

1. **Server authorization:** anonymous, inactive, wrong-role, foreign-record and archived-record denial.
2. **State integrity:** duplicate tap/retry, stale revision/review, concurrent action and interrupted upload behavior.
3. **File security:** invalid type/size/content, foreign download, expired download and approved-record lock.
4. **Role journey:** administrator → coordinator → company → student, plus two-user isolation where records are shared/scoped.
5. **Device behavior:** physical Android file picker/camera/download/share/keyboard/background-resume; iOS if iOS is in launch scope.
6. **Accessibility:** screen reader, large text, focus order, contrast and touch targets.
7. **Release verification:** full lint, contract checks, migration ledger verification, Android bundle/build, signed install and rollback/restore evidence.

## Immediate next actions, in order

1. Approve the PHP/MySQL–Supabase coexistence decision and the initial Android pilot scope.
2. Resolve the current full-project lint debt and establish CI before adding another broad workflow.
3. Finish Phase 2 recovery/profile/device authorization acceptance.
4. Complete the Phase 4 live onboarding gate and requirements device UAT.
5. Deliver Phase 5 as the next functional vertical: attendance actions, journals and reports.
6. Do not build a production APK until the applicable release gates above are checked off.

## Documentation rule

For every code, configuration, dependency, API, schema or asset change:

1. update `CHANGELOG.md` with what changed, why, verification and limitations;
2. update this plan and `IMPLEMENTATION_ROADMAP.md` when a phase/status changes;
3. never claim a workflow is complete from static source or a successful bundle alone; and
4. record any new authority required before migrations, data imports, production writes, account provisioning or signing-key changes.
