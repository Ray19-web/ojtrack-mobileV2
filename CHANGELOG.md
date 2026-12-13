# OJTRACK mobile change log

All functional, visual, asset, dependency, API, schema and configuration changes in this application must be recorded here in the same change set that makes them. Update `IMPLEMENTATION_ROADMAP.md` when a roadmap phase, milestone, decision or acceptance status changes.

## Unreleased

### Student Onboarding, Journal Proof Images, Synced DTR Customization & PDF Logos, & Company/Coordinator Parity — 13 December 2026

- **Student Onboarding & Profile (`Root.jsx`, `StudentTasks.jsx`, `Profile.jsx`):**
  - Gated pending/onboarding students to the `OJT Setup` onboarding view (`StudentTasks onboardingOnly`) until onboarding completes, and removed the `Onboarding` tab once onboarded (leaving `Requirements` and `Reports` with working search and status filter chips).
  - Updated `Root.jsx` to load `fetchDashboardWorkspace()` and `fetchProfileWorkspace()` via `Promise.allSettled` so `liveProfile` loads cleanly even during onboarding, and exposed `params: tabParams` on `nav`.
  - Updated `Profile.jsx` to immediately reflect saved profile edits in `store.liveProfile`.
- **Journal Proof Image Upload & Inline Preview Across Roles (`featureFiles.js`, `PrivateImage.jsx`, `StudentJournal.jsx`, `CoordReviews.jsx`, `ReviewDetail.jsx`, `CoordStudentProfile.jsx`, `SubmissionDetail.jsx`, `Announcements.jsx`, `dates.js`):**
  - Fixed `uploadFeatureFile` in `src/lib/featureFiles.js` to pass `context` (`x-context: JSON.stringify(context)`) and exported `attachJournalFile`.
  - Created reusable `PrivateImage` (`src/components/PrivateImage.jsx`) to fetch signed URLs, render images inline with tap-to-open/download and retry, and show clean file cards for PDF/DOCX documents.
  - Updated `StudentJournal.jsx` to replace the full-width button with a floating `+ Add` `<Fab />`, remove the `Claimed hours` field, submit journal entries with proof images atomically via `uploadFeatureFile` (`mobile_commit_feature_upload`), validate JPG/PNG magic bytes and 2 MB limit, show live local image previews, fix the `Pending` filter chip to match `submitted`, and display `Proof image attached` / `No proof image` indicators on list cards and inline previews in `JournalSheet`.
  - Updated `CoordReviews.jsx`, `ReviewDetail.jsx`, `CoordStudentProfile.jsx`, `SubmissionDetail.jsx`, and `Announcements.jsx` to display inline image previews (`PrivateImage`) and explicit attachment indicators across Journals, Reports, Requirements, and Announcements.
  - Fixed `TODAY`, `fmt()`, and `short()` in `src/utils/dates.js` to use the real current local date and parse ISO timestamps cleanly (fixing `Dec NaN, 2026`).
- **Synced DTR PDF Customization & Embedded Logos (`dtrPdf.js`, `DtrCustomizeSheet.jsx`, `StudentAttendance.jsx`, `CoordStudentProfile.jsx`, `AdminAttendance.jsx`, `SupAttendance.jsx`):**
  - Upgraded `src/utils/dtrPdf.js` (`buildDtrPdfUint8`) to use `pdf-lib/cjs/index.js` and embed both **Left** and **Right** logos (PNG/JPEG with web canvas & native file fallbacks) alongside customized organization details, contact lines, certification statement, and signatory details.
  - Created reusable `DtrCustomizeSheet` (`src/components/DtrCustomizeSheet.jsx`) synced with Supabase (`mobile_get_dtr_profile`, `mobile_save_dtr_profile`, `public.dtr_document_profiles`) and `AsyncStorage` cache, with `Save changes` and `Save & download PDF` actions and inline error/success notices.
  - Redesigned `StudentAttendance.jsx` Daily Time Record cards to match the Coordinator DTR layout (`date`, `X.XXh`, `AM` / `PM` times, remarks, real period label) and wired `DtrCustomizeSheet` into all 4 roles (**Student**, **Coordinator**, **Company**, **Admin**).
- **Company Dashboard & Trainees (`SupHome.jsx`, `SupTrainees.jsx`):**
  - Wired **Record attendance** on `SupHome.jsx` to navigate to `Trainees` and immediately open the **Bulk Time In / Time Out** modal (`nav.params?.openBulk`).
- **Supabase RPCs Updated (SQL applied in Supabase):**
  - Allowed `'active'` and `'closed'` academic terms in `private.assert_requirement_student`, `public.mobile_review_requirement`, `private.profile_workspace_data`, `public.mobile_save_journal_entry`, `private.feature_target`, `private.ready_actor`, and `private.assert_student_ready`.
  - Updated `public.mobile_review_requirement` to automatically transition completed onboarding enrollments to `'ongoing'` and activate `'pending'`/`'planned'` placements.
  - Updated `public.mobile_journal_workspace` to include `attachment_id` in returned entries/revisions.
  - Added shared `public.dtr_document_profiles`, `public.mobile_get_dtr_profile()`, and `public.mobile_save_dtr_profile(jsonb)`.
- Verification: `npm run lint` passed with 0 errors; `npm test` passed (98 / 98 tests).

### Coordinator Evaluations, Reports & Reviews, PDF Export, & UX Fixes — 12 December 2026

- **Report Templates Persistence (`CoordManage.jsx`):** Wired **Templates → Reports** to load from and save to Supabase (`mobile_list_report_templates`, `mobile_save_report_template`) instead of local-only state.
- **4-Step Evaluation Form Builder (`LiveEvalSheet.jsx`, `evaluations.js`, `CoordManage.jsx`):** Implemented the 4-step builder (**1. Details**, **2. Questions**, **3. Rules**, **4. Review & Publish**) backed by `mobile_eval_get_form`, `mobile_eval_add_section`, `mobile_eval_delete_section`, `mobile_eval_add_criterion`, `mobile_eval_delete_criterion`, `mobile_eval_add_rule`, `mobile_eval_delete_rule`, and `mobile_eval_publish_form`.
- **Send Evaluation to Company & Form Submissions (`SendEvalSheet.jsx`, `EvalSubmissionsSheet.jsx`):** Added **Send to Company** (scoped to the coordinator's active-term companies via `mobile_eval_companies` and `mobile_eval_send_form`) and **Form Submissions** (`mobile_eval_submissions`).
- **Reports & Evaluations Reviews (`CoordReviews.jsx`, `EvalReviewSheet.jsx`, `requirements.js`):** Added **For Review**, **Approved**, **Returned**, **Not Submitted**, and **Company Evaluations** filter chips with live counts, search bars across **Requirements**, **Reports**, and **Journals**, and clickable completed evaluations opening the **Review Evaluation** modal (`mobile_eval_submission_detail`).
- **Evaluation PDF Export (`evaluationPdf.js`, `ustpLogoJpg.js`, `EvalReviewSheet.jsx`):** Embedded the exact USTP logo image (`assets/ustp-logo.png`), added the summary/feedback/signature boxes on Page 1, and fixed mobile base64 encoding (`strToBase64`) + web `Uint8Array` blob output.
- **Navigation, Messages & Keyboard (`Root.jsx`, `Messages.jsx`, `Chat.jsx`, `messages.js`):** Kept the active tab mounted behind stack screens so pressing Back preserves sub-tabs and filters across all roles; replaced `+ New message` with a floating `+ Add` `<Fab />`; normalized `fetchMessagePage`; and enabled `KeyboardAvoidingView` `height` behavior on Android in `Chat.jsx`.
- Verification: `npm run lint` passed with 0 errors.

### Admin Attendance DTR Modal, DTR PDF Generator, & BSIT Demo Data — 11 December 2026

- Updated `AdminAttendance.jsx` (`src/screens/admin/AdminAttendance.jsx`) and `admin.js` (`src/lib/admin.js`) to list ongoing/completed OJT students and open a per-student **Daily Time Record (DTR)** modal sheet with Attendance Days, Total Recorded Hours, and AM/PM time logs.
- Added `src/utils/dtrPdf.js` (pure-JS PDF 1.4 generator matching the web `dtr-pdf.php` two-column bordered grid layout) and wired the **Download DTR PDF** button at the bottom of the DTR sheet.
- Seeded non-destructive demo records in Supabase for 3 existing BSIT students (`S20260004` completed, `S20260005` ongoing, `S20260006` pending/onboarding) across Requirements, Attendance, Daily Journals, Reports, Certificates, and Announcements.
- Verification: `npm test` (84 / 84) and `npm run lint` (0 errors/warnings) passed.

### Admin Phase E1–E4 Oversight Screens — 11 December 2026

- Added read-only Administrator oversight screens and data fetchers (`src/lib/admin.js`):
  - **Attendance oversight** (`src/screens/admin/AdminAttendance.jsx`) with search, Present/Absent filter, and pagination.
  - **Evaluations oversight** (`src/screens/admin/AdminEvaluations.jsx`) with search and Published/Draft filter.
  - **Certificates oversight** (`src/screens/admin/AdminCertificates.jsx`) with search and immutable certificate snapshot `<Sheet>`.
  - **Reports oversight** (`src/screens/admin/AdminReports.jsx`) with search and submission status filter.
- Registered routes in `src/navigation/stack.js` and added navigation entries in `src/screens/admin/AdminMore.jsx`.
- Verification: `npm test` (84 / 84) and `npm run lint` (0 errors/warnings) passed; live data queries remain subject to device testing.

### Admin UX, Announcements, & Modal Notifications — 11 December 2026

- **Dashboard (`AdminHome.jsx` & `Root.jsx`):** Wired Dashboard overview cards (**Coordinators**, **Companies**, **Programs**, **Accounts**, and **Placement rate this term**) to navigate directly to their exact target screen and segment.
- **Setup (`AdminSetup.jsx`):** Added consistent `<SearchBar>` and status `<Chips>` filters across all four Setup tabs (**Terms**, **Programs**, **Coords**, **Companies**).
- **User accounts (`AdminAccounts.jsx` & `admin.js`):** Added **All statuses / Active / Inactive** filter chips, selection-mode toolbar replacing filter chips with **Select all / Clear** (left) and context-aware **Activate / Deactivate / Archive / Restore** (right), and disabled self-selection.
- **Announcements (`Announcements.jsx` & `supabase.js`):** Added floating `+ Add` button, top search + inline **Archive**, audience filter chips, card layout with avatar/tags/footer, `announcement_post_attachments` + `attachments` (`detected_mime`, `storage_key`) loading, inline image previews, and **Current attachments** in `AnnSheet`.
- **Notifications (`NotificationsSheet.jsx`, `Header.jsx`, `Root.jsx`):** Converted Notifications into a modal `<Sheet>`, added an unread dot on the header bell, and added 30-second background polling to notify automatically when new updates arrive.
- Verification: `npm test` (84 / 84) and `npm run lint` (0 errors/warnings) passed.

### Selection-mode toolbar & Select all on User accounts — 11 December 2026

- Updated `AdminAccounts.jsx` (`src/screens/admin/AdminAccounts.jsx`) so selecting one or more accounts replaces the search and role-filter bar with the bulk-selection toolbar, including a **Select all** button for all selectable accounts on the current page (excluding the signed-in administrator's own account) alongside **Clear**.
- Verification: `npm test` and `npm run lint` passed.

### Context-aware bulk actions & self-protection on User accounts — 11 December 2026

- Updated `AdminAccounts.jsx` (`src/screens/admin/AdminAccounts.jsx`) to disable bulk selection on the signed-in administrator's own row, show `Activate selected` / `Deactivate selected` only when the selected accounts include `inactive` / `active` rows respectively, add a `Clear` selection button, and display `Company` instead of lowercase `company`.
- Verification: `npm test` and `npm run lint` passed.

### Removed account creation button from User accounts screen — 11 December 2026

- Removed the `+ Create account` button and `AccountCreateSheet` trigger from `AdminAccounts.jsx` (`src/screens/admin/AdminAccounts.jsx`), keeping account creation scoped to the role-specific `Students` and `Setup` (`Coords` / `Companies`) screens.
- Verification: `npm test` and `npm run lint` passed.

### Accounts list "permission denied for table users" fix — 11 December 2026

- `fetchAdminAccounts` (`src/lib/admin.js`) no longer requests the non-granted `users.email` / `users.created_at` columns. It reads only `id,name,role,status` and merges emails from the administrator-guarded `mobile_admin_overview` `user_emails` map; email search matches through that map.
- Verification: `npm test` and `npm run lint` passed; confirm on device with an administrator account.

### Stacked full-label program chips for student and coordinator sheets — 11 December 2026

- Added `formatProgramChoiceLabel` (`src/lib/adminStudentValidation.js`) and unit tests (`src/lib/adminStudentValidation.test.js`) to format program options consistently as `CODE — Program Name` without duplicating the code prefix.
- Added a `stack` layout option to `Chips.jsx` (`src/components/Chips.jsx`) with safe multi-line wrapping on narrow screens so long program names stack vertically one per row.
- Updated `StudentSheet.jsx` (both Profile and Assignment tabs), `AccountCreateSheet.jsx` (Student and Coordinator creation), and `CoordSheet.jsx` to display `ASSIGNED PROGRAM` options as stacked `CODE — Full Program Name` chips.
- Verification: `npm test` and `npm run lint` passed.

### Floating Add button on Administrator Students + validation module — 11 December 2026

- Added `src/lib/adminStudentValidation.js` and Node unit tests (`src/lib/adminStudentValidation.test.js`) covering `LAST, FIRST MIDDLE` student display formatting, program-coordinator resolution, student provisioning validation, student profile editing (including stale-name recomputation and name extension checks), and active-term OJT assignment validation.
- Added the floating `+ Add` button (`<Fab>`) to `AdminStudents.jsx` (`src/screens/admin/AdminStudents.jsx`) wired to the role-locked `AccountCreateSheet` (`fixedRole="student"`) and `createManagedAccount`, plus a Retry button on student list errors and non-disruptive background refresh after provisioning so the setup-code sheet stays visible.
- Hardened `StudentSheet.jsx` (`src/screens/admin/sheets/StudentSheet.jsx`) and `AccountCreateSheet.jsx` (`src/screens/admin/sheets/AccountCreateSheet.jsx`): switched cramped `<Seg>` program, partner company, and OJT status selectors to wrapping `<Chips>` (preserving inactive assigned programs/companies), integrated `adminStudentValidation`, and auto-linked newly created students to their program's coordinator.
- Verification: `npm test` and `npm run lint` passed; live student provisioning and profile/assignment saves against Supabase remain subject to device testing.

### Administrator Setup audit & reliability fixes — 11 December 2026

- Added `src/lib/adminSetupValidation.js` and Node unit tests (`src/lib/adminSetupValidation.test.js`) covering real calendar date validation (including leap years), term date ordering, program code normalization and duplicate checks, structured person-name computation, and coordinator program-code fallback resolution.
- Hardened `AdminSetup.jsx` (`src/screens/admin/AdminSetup.jsx`): surfaced academic-term activation/deletion errors directly inside the confirmation sheet, added a Retry button on initial/refresh load failures, preserved loaded lists during background refresh instead of blanking the screen, labeled draft academic terms as `Draft` instead of `Not submitted`, and updated the top notice text.
- Fixed `TermSheet.jsx` (`src/screens/admin/sheets/TermSheet.jsx`) to validate real calendar dates and avoid `NaN` in `Academic year end` during partial input.
- Fixed `ProgramSheet.jsx` (`src/screens/admin/sheets/ProgramSheet.jsx`) to normalize program codes to uppercase and reject duplicate codes locally before saving.
- Fixed `CoordSheet.jsx` (`src/screens/admin/sheets/CoordSheet.jsx`) and `CompanySheet.jsx` (`src/screens/admin/sheets/CompanySheet.jsx`) to recompute `name` / `supervisorName` from structured first/middle/last name fields instead of sending stale names, replaced the cramped `<Seg>` program bar in `CoordSheet` with wrapping `<Chips>` (retaining inactive assigned programs), added duplicate coordinator ID validation, and added clear MOA upload confirmation feedback in `CompanySheet`.
- Hardened `AccountCreateSheet.jsx` (`src/screens/admin/sheets/AccountCreateSheet.jsx`) and `src/lib/accounts.js` to use wrapping `<Chips>` for Program and Active Term selection, resolve coordinator program codes reliably, support structured supervisor name fields for companies, guard against non-JSON HTTP error bodies, and reuse an idempotent `request_id` across retries of the same payload.
- Verification: `npm test` and `npm run lint` passed; live end-to-end mutations against Supabase remain subject to device testing.

### Extended floating Add button on Administrator Setup — 11 December 2026

- Updated `Fab.jsx` (`src/components/Fab.jsx`) to render an extended tonal `+ Add` floating action button (`borderRadius: 18`, soft blue surface `#DCE8FA` with `C.navy` label/icon, elevation shadow) anchored above the bottom tab bar.
- Updated `Screen.jsx` (`src/components/Screen.jsx`) so scroll content receives extra bottom padding when `fab` is present, preventing the floating button from obscuring the bottom card.
- Replaced the inline full-width `+ New academic term` and `+ New program` buttons in `AdminSetup.jsx` (`src/screens/admin/AdminSetup.jsx`) with the floating `+ Add` button, and enabled the floating `+ Add` button on `Coords` and `Companies` too by opening a role-locked `AccountCreateSheet` (`fixedRole` in `src/screens/admin/sheets/AccountCreateSheet.jsx`) wired to the protected `mobile_account_options` and `account-lifecycle` provisioning workflow.
- Verification: `npm test` and `npm run lint` passed; visual placement and live coordinator/company provisioning against Supabase remain subject to device testing.

### Automatic role identification on login — 11 December 2026

- Removed the manual `"Sign in as"` role selector chips from `Login.jsx` (`src/screens/auth/Login.jsx`) and replaced the role-specific identifier label with a unified **Student ID or Email** field (including in `ForgotSheet`).
- Added `src/navigation/loginIdentifier.js` (`validateLoginIdentifier`, `resolveSignInEmail`, `studentAuthEmail`) and Node unit tests (`src/navigation/loginIdentifier.test.js`) so Student IDs map to the existing student auth alias and email addresses normalize cleanly without requiring a client-side role choice.
- Updated `Root.jsx` (`src/navigation/Root.jsx`) to remove the client-side role mismatch rejection; `mobile_me` (`parseAuthenticatedProfileResponse`) remains the authoritative server source that identifies the user's role (`student`, `coordinator`, `supervisor` from `company`, or `admin`) and routes directly to their role workspace.
- Verification: `npm test` and `npm run lint` passed; live multi-role sign-in against Supabase remains subject to installed-device UAT.

### Monthly report snapshot mutation response validation — 2 December 2026

- Added a runtime guard requiring a snapshot object and validating the optional numeric totals displayed by Student Compilations: `attendance_days`, `credited_minutes` and `journal_days`. Missing/null totals remain compatible with the screen's existing zero-value fallbacks; unrelated fields and RPC errors are preserved.
- An invalid successful response now warns that the permanent snapshot may already have been submitted and directs the student to reopen Compilations before retrying. Added dependency-free Node contract tests.
- This narrow guard does not validate the backend deployment/schema or prove installed-device monthly report submission.

### Certificate-issuance mutation response validation — 2 December 2026

- Added a runtime guard requiring a non-empty displayable `certificate_no` from `mobile_issue_certificate`, which the Company screen uses in its issuance confirmation. Invalid successful responses now warn that the permanent certificate may already have been issued and to reopen Certificates before retrying; unrelated result fields and RPC errors are preserved. Added dependency-free Node contract tests.
- This narrow guard does not validate certificate workspace data, backend deployment/schema compatibility or installed-device certificate issuance.

### Requirement-review mutation response validation — 2 December 2026

- Added a runtime guard for the optional nullable `onboarding_complete` boolean consumed by the requirement-review confirmation. Malformed successful results now reach the existing review error state instead of showing the wrong confirmation; extra result fields and RPC error behavior are preserved. Added dependency-free Node contract tests.
- This is narrow mutation coverage only; other review, journal, report, attendance, profile and upload results remain unvalidated.

### Upload response validation assessment — 2 December 2026

- Deferred upload-response validation because no upload result fields are consumed by the mobile callers: requirement submission awaits and ignores the endpoint result, feature uploads discard it before commit, and announcement attachment flow also ignores the upload and attach results.
- No upload response schema is documented in this app. A runtime guard and contract test would therefore require guessing; the next step is to obtain an authoritative endpoint/RPC response contract or backend contract tests, then validate only fields the client consumes.

### File download response validation — 2 December 2026

- Added a runtime guard requiring a non-empty `url` for successful requirement-document and feature-file downloads, which their screens pass directly to `Linking.openURL`. Extra response fields, upload responses and existing HTTP/RPC errors are unchanged. Added dependency-free Node contract tests.
- This does not validate upload/commit payloads, backend deployment/schema compatibility or installed-device file access.

### Announcement creation mutation response validation — 2 December 2026

- Added a runtime guard for the `mobile_create_announcement` result's ID, which the shared Announcements screen consumes to attach files to a newly created announcement. Malformed successful responses now use a generic save error instead of proceeding with an invalid file target; valid response fields and RPC errors are preserved. Added dependency-free Node contract tests.
- Other mutation results, upload responses, remaining file-response fields and backend deployment/schema compatibility remain outside this coverage.

### Report and journal workspace runtime validation — 2 December 2026

- Added runtime validation for the student and coordinator report-assignment reads and the shared `mobile_journal_workspace` response, limited to fields consumed by Student Tasks, Coordinator Reviews, Student Journal and the Student dashboard.
- Malformed successful responses now reach the existing screen error states instead of becoming empty success data or failing during rendering. Coordinator report latest-submission sorting and submitted-row filtering are unchanged; journal rows and unrelated response fields are preserved. Added dependency-free Node tests.
- Monthly report snapshot submission results, journal/report mutations, file uploads and other file-response fields remain outside this coverage.

### Coordinator requirement-review runtime validation — 2 December 2026

- Added a runtime guard for the coordinator requirement-review rows and nested submission, student, and attachment fields consumed by Reviews. Valid rows retain unrelated properties; submissions are sorted newest-first and only assignments with a latest submitted attachment remain in the queue.
- Malformed successful query results now reach the existing requirements error state instead of becoming an empty review queue or failing during sorting/rendering. Added dependency-free Node contract tests. This remains narrow read-response coverage; monthly snapshot submission, mutations, file uploads and other file-response fields, and backend deployment remain outside validation.

### Student requirements workspace runtime validation — 2 December 2026

- Added a runtime guard for the assignment rows and nested version/submission fields consumed by Student Tasks and Submission Detail. Empty assignment lists and nullable optional text/relationship fields remain valid; unrelated properties are preserved.
- Malformed successful query results now reach the existing requirements error state instead of being treated as an empty list or failing later during rendering. Added dependency-free Node contract tests. This is limited to the student requirements read and does not validate coordinator reviews, mutations, file uploads and other file-response fields, or backend deployment.

### Attendance workspace runtime validation — 2 December 2026

- Added a runtime guard for `mobile_attendance_workspace` fields consumed by Student Attendance and Supervisor Attendance: the `records` list and its date, AM/PM presence, hours, credited minutes and student ID fields; optional trainee rows and their student ID, name, student number, placement status and rendered hours; optional period summary metrics; and the workspace date. Optional/nullable consumed values and unrelated properties remain allowed.
- Malformed successful responses now reject with a generic official-attendance error instead of reaching list rendering or attendance selection as invalid data. RPC errors retain their existing handling. Added dependency-free Node contract tests; this is narrow attendance coverage only, not validation of all Supabase responses or mutation results.

### Messages workspace runtime validation — 2 December 2026

- Added dependency-free runtime validation for `mobile_threads_workspace` inbox rows, message contacts, paged thread messages, read receipts and the created `thread_id`, limited to fields consumed by Messages and Chat.
- Malformed successful responses reject with a generic official-messages error instead of becoming empty success data. Existing UI error surfaces handle inbox/contact/thread errors; RPC errors retain their existing handling. Added Node built-in contract tests. Other Supabase responses and mutation results remain outside this coverage.

### Notifications workspace runtime validation — 2 December 2026

- Added a runtime guard for `mobile_notifications_workspace`: `items` must be an array of records; consumed `id` values must be strings or finite numbers when present; `notif_type`, `message`, `created_at` and `link` must be strings when present; and `is_read` must be a boolean or finite number when present. Consumed fields remain optional/nullable and unrelated properties are preserved.
- Malformed data rejects with a generic official-notifications error and uses the existing loading/error screen instead of being converted into an empty-list success. RPC errors retain their existing error behavior. Added dependency-free Node contract tests; this is narrow notifications coverage only, not global validation of Supabase responses or mutation results.

### Dashboard workspace runtime validation — 2 December 2026

- Added a runtime guard for `mobile_dashboard_workspace` that validates the supported role and only fields consumed by the role dashboards: student hour/progress metrics; company name, trainee rows and three summary counts; coordinator term name, student-hour rows and five summary counts; and administrator status summaries, activity rows and analytics. Optional/nullable consumed fields remain optional, numeric display values accept finite numbers or numeric strings, and unrelated properties are preserved.
- Malformed dashboard data rejects with a generic official-dashboard error and follows the existing workspace error notice; it is not replaced with sample/demo data. Added dependency-free Node contract tests. This is narrow dashboard coverage only; runtime validation remains incomplete for other Supabase responses and mutation results.

### Profile workspace runtime validation — 2 December 2026

- Added a runtime guard to the `mobile_profile_workspace` read for only the fields consumed by Profile: optional nullable strings for contact/email, student/program/coordinator/company identifiers and names, year level and department; optional nullable string or finite number display values for required hours and trainee count. Other fields are preserved.
- Invalid shapes and RPC errors reject with a generic profile-load error. Profile displays an explicit loading/error notice and disables profile save until the validated workspace is available, rather than rendering placeholder profile data after a failure.
- Added dependency-free Node tests for valid role-specific fields, nullable/omitted fields, invalid shapes/types, preserved unrelated fields and sanitized RPC errors. Other Supabase responses and mutation results remain unvalidated; no backend requests or writes were made.

### Authenticated profile role validation — 2 December 2026

- Added a runtime guard for the `mobile_me` response used during sign-in and session restoration: it must be a non-array object with its own `role` field equal to `student`, `coordinator`, `company` or `admin`. Other profile properties are preserved; the existing `company` to `supervisor` UI mapping is unchanged.
- The Login form displays `onLogin` failures as a form notice, so invalid profiles and RPC errors use only the generic inactive/setup/recovery message there; backend error details are not surfaced. Session restoration still signs out on profile failure without showing this message. Added dependency-free Node tests for valid roles, role mapping, extra-field preservation, invalid shapes and RPC error classification.
- This covers only the authenticated profile role gate; other Supabase RPC responses, auth results and mutation responses remain outside runtime validation. No Supabase/backend requests or writes were made.

### Mobile CI baseline — 2 December 2026

- Added app-scoped GitHub Actions checks for the existing Node regression tests, full-project lint and Android bundle export; pull requests run the job only when the mobile app or workflow changes.
- Android export uses non-routable CI-only Supabase placeholders and requires no project secrets. Response-contract validation and broader unit/contract coverage remain outstanding.

### Session lifecycle regression tests — 2 December 2026

- Added dependency-free Node tests for cleared local session state and stale request-generation invalidation, without rendering the app or connecting to Supabase.
- Documented the targeted test/lint commands and the installed-device authentication, recovery, authorization and account-state UAT that remains necessary.

### Session cleanup rejects stale workspace requests — 2 December 2026

- Sign-out, profile/role-rejected sign-in and invalidated auth restoration now clear navigation and session-scoped data together. Dashboard/profile requests from an older session are ignored when they finish late, and a new session starts with cleared workspace data.
- No backend contract or account data was changed. Installed-device auth/recovery UAT and backend authorization/account-state acceptance remain required.

### Profile actions prevent duplicate submissions — 2 December 2026

- Contact-number saves and password changes now disable their submit controls while the request is in flight and ignore duplicate taps, avoiding repeated profile/auth requests from rapid input.
- Existing server authorization and password rules remain unchanged. No backend or account data was changed; Phase 2 still requires four-role sign-in/profile/sign-out/recovery UAT on installed Android builds and account-state/authorization acceptance.

### Profile editing no longer shows prototype data — 2 December 2026

- The Profile screen now starts the contact field blank until the official profile response supplies a value, and no longer substitutes a sample student ID.
- Removed the editable address and fake avatar-save action; the screen now states that address and avatar updates are unavailable until their authorized server workflows are connected.
- No backend or account data was changed. Profile-field, avatar and role-specific acceptance remains required.

### Existing-student assignment validates required hours — 2 December 2026

- The student assignment editor now rejects non-numeric, zero or negative required training hours before calling the protected assignment workflow.
- Server validation remains authoritative; no account or institutional record was created or changed. Approved disposable-record validation, authorization and placement-history acceptance remains required.
- Verification: `npx eslint src\screens\admin\sheets\StudentSheet.jsx` passed.

### Administrator student options fail safely — 2 December 2026

- The Students screen now shows administrator overview/options loading failures instead of silently substituting empty choices, and provides an explicit retry.
- Student profile, assignment, archive and restore mutations are disabled until the official options load succeeds; the handler also guards every mutation against stale or unavailable options.
- No backend, account or institutional records were changed. Approved disposable-account acceptance for provisioning, validation, authorization and placement history remains required.

### Student provisioning validates optional email and required hours — 2 December 2026

- The account-creation form now rejects a malformed optional student email and non-positive or non-numeric required training hours before calling the protected account-provisioning workflow.
- Server validation remains authoritative; no account or institutional record was created. Disposable-account provisioning and validation acceptance remains required.
- Verification: `npx eslint src\screens\admin\sheets\AccountCreateSheet.jsx` passed.

### Coordinator evaluation list uses the official workspace — 2 December 2026

- Replaced the Coordinator Templates screen's persisted demo evaluation forms and fabricated sent/response totals with `mobile_evaluation_workspace`.
- Evaluation form status, scoring mode, criterion count, dispatch count and submitted-response count now come from Supabase.
- Removed the local fake create/edit/send controls; full server-backed evaluation authoring remains the next Coordinator implementation step.

### Coordinator journal reviews use official revisions — 2 December 2026

- Replaced the remaining sample Coordinator journal queue with submitted revisions from `mobile_journal_workspace`.
- Coordinators can now approve or return the latest official journal revision via `mobile_review_journal`, with server-managed protection and student notification.

### Coordinator report reviews use official submissions — 2 December 2026

- Replaced the Coordinator Reviews screen's sample report queue with scoped `report_assignments` and their latest submitted report revisions.
- Coordinators can now approve or return a live report through `mobile_review_report`; the server controls status, feedback notifications and protected approved records.
- Coordinator journal review data remains the next parity item and is still clearly separate from the now-live report path.

### Student navigation reflects live capabilities — 2 December 2026

- Removed stale Student More labels that advertised PDF downloads and a hard-coded unread-message count.
- Navigation now describes the official records and server-generated monthly evidence workflows actually available in the app.

### Monthly compilation submits server-generated evidence — 2 December 2026

- Replaced the demo monthly compilation cards, local submitted state and false PDF download confirmation with `mobile_submit_monthly_report`.
- Students now submit a selected completed month. Supabase generates the official attendance and journal snapshot, enforces month eligibility, and sends it to coordinator review.

### Student dashboard no longer reads local journal data — 2 December 2026

- Replaced the Student dashboard's persisted demo journal counter with the official `mobile_journal_workspace` summary.
- Journal status labels now describe server records under review and show a loading state while the official summary is fetched.

### Student journal saves official revisions — 2 December 2026

- Connected the Student Journal editor to `mobile_journal_workspace` and `mobile_save_journal_entry` instead of displaying a read-only local prototype.
- Students can now create or revise eligible journal entries with activities, learnings, challenges and claimed minutes; the server controls revisioning, review state and approved-entry locking.
- Removed the fake proof-image count and camera action. The UI now clearly states that journal attachments are not available yet.

### Student reports use the protected submission path — 2 December 2026

- Replaced the Student Requirements screen's sample report list with role-scoped `report_assignments` and submission history.
- Connected report file and required narrative submission to the established private `feature-files` upload/commit flow. Reports require exactly one selected file, and the server retains authority over versioning and review status.
- The existing protected requirement upload flow remains in place; this change avoids a second, local-only report path.

### Student evaluation results use official data — 2 December 2026

- Replaced demo evaluation scores with the role-scoped `mobile_evaluation_workspace` response.
- Students now see only submitted official results, including criteria-level scores and evaluator comments when available. The screen accurately identifies PDF export as unavailable.

### Student certificates use official records — 2 December 2026

- Replaced the Student screen's shared local certificate state and false Download confirmation with `mobile_certificate_workspace`.
- Students now see only their official certificate records and can view their immutable snapshot details. The UI clearly states that PDF export has not yet been implemented.

### Company certificates now use official eligibility — 2 December 2026

- Replaced Company certificate template demo state, locally invented eligibility checks and fake issue actions with `mobile_certificate_workspace` and `mobile_issue_certificate`.
- Company accounts now retrieve their own trainee roster, request server-evaluated eligibility for a selected trainee, and can issue only the permanent certificate allowed by the existing Supabase policy.
- Added the real issued-certificate list and removed the UI's unsupported template editing and fake local certificate snapshots.

### Company evaluations are live and final — 2 December 2026

- Replaced the Company evaluation sample list and local-only score save with the established `mobile_evaluation_workspace` and `mobile_submit_evaluation` Supabase contracts.
- Company accounts can now see only their coordinator-issued evaluation requests, score every server-defined criterion within its permitted range, add optional comments, and submit the official record.
- Submitted evaluations now display their returned official score as read-only; the application no longer claims that a local prototype save was sent to the coordinator.

### Company attendance uses the official clock — 2 December 2026

- Replaced the Company attendance screen's stored demo-style Present/Absent controls with the protected `mobile_company_bulk_attendance` command used by the existing mobile project.
- Attendance now loads active trainee placements and existing records from `mobile_attendance_workspace`, submits only an explicit **Time In** or **Time Out**, then refreshes the official data returned by Supabase.
- Removed fixed local-hour crediting and false “saved” feedback. The database remains the sole source for attendance time and credited hours.

### Onboarding prototype safety — 1 December 2026

- Removed sample onboarding tasks and the form whose Save action only dismissed the sheet without persisting data. The Onboarding tab now states that information and completion are not connected to official records; live Requirements behavior is unchanged.
- Verification: `npm run lint` passed and `npx expo export --platform android` completed successfully (859 modules). No backend data was accessed or changed.

### Implemented — 21 November 2026

- Corrected the root app entry so `App.js` mounts the OJTRACK application instead of the Expo starter screen.
- Added browser-preview dependencies: `react-dom` and `react-native-web`.
- Added a slide-up entrance animation to the login panel.
- Added a draggable login-sheet handle with spring snapping between expanded and lowered positions.
- Made the campus image a full-screen login background so lowering the panel does not expose a plain navy gap.
- Added keyboard avoidance and focused-field scrolling for the login identifier and password fields.
- Updated the shared field component so screens can supply focus/blur handlers without losing its focus styling.
- Added and applied the supplied OJTRACK campus, wordmark and mark assets. The OJTRACK mark is used in the login header and app icon configuration.
- Created `IMPLEMENTATION_ROADMAP.md`, documenting the website/old-mobile/current-mobile comparison, missing functionality, target architecture and phased completion plan.
- Recorded the approved architecture decision: reuse the existing Supabase backend from `../../mobile` for this app. The PHP/MySQL website is not automatically synchronized and requires a separate coexistence/cutover decision before production release.
- Recorded the mandatory existing-data rule: this app must use the exact populated Supabase project configured by `../../mobile`; creating a replacement project/schema, resetting/importing data, replaying setup migrations or provisioning records is prohibited without separate explicit authorization.
- Ran the old mobile project's read-only Supabase preflight against the configured existing project. Catalog access, `mobile_me`, and privileged provisioning all returned the expected anonymous permission denials; no data was read or changed.
- Added the Expo-compatible Supabase client, AsyncStorage adapter and React Native URL polyfill.
- Added an ignored local `.env` file using the same existing public Supabase URL and publishable key configuration as `../../mobile`; no values are recorded in source control or this log.
- Added `src/lib/supabase.js`, including the exact existing student-ID sign-in alias mapping.
- Replaced demo login with Supabase password sign-in and the existing `mobile_me` profile/role check. Company profiles map to the current UI's Supervisor role only after server validation.
- Added the existing `mobile_dashboard_workspace` read contract after successful sign-in. The Student dashboard now uses its live official hours, required hours, progress and remaining-hours values when returned; other dashboard widgets remain mock data pending their feature adapters.
- Connected the Coordinator dashboard to the same live workspace response for assigned students, placements, review counts, aggregated training hours and the behind-schedule list, retaining mock fallback values while a response is unavailable.
- Connected the Supervisor dashboard to live company/trainee counts, evaluation and certificate summary values, and trainee progress from the existing workspace response, with mock fallback values while unavailable.
- Connected the Administrator dashboard to live workspace/admin analytics values for placement progress, active account/company summaries, OJT status totals and recent activity, with safe mock fallbacks while unavailable.
- Connected the shared Profile display to the existing `mobile_profile_workspace` response for real account identity, status and role-specific school-managed details. Profile mutations, password changes and avatar uploads remain pending authenticated workflows.
- Connected Notifications to the existing account-scoped `mobile_notifications_workspace` Supabase response. Mark-read actions and safe notification routing remain pending.
- Added the existing authorized `mobile_read_notification` action. Tapping an unread live notification marks it read only after Supabase accepts the request; safe destination routing remains pending.
- Connected Announcements to the role-scoped `mobile_announcements_workspace` response. Live announcement management is deliberately disabled until the authorized create/edit/archive actions are implemented, preventing false local saves.
- Connected the Messages inbox to the authorized `mobile_threads_workspace` response. Live threads replace mock rows; new-thread and message-send actions remain disabled until their authorized contracts are wired.
- Added Expo SecureStore and its config plugin for encrypted native Supabase-session persistence. Android/iOS now use protected device storage; web preview retains AsyncStorage because browser storage has different security capabilities. A new native build is required for installed-app verification.
- Began Phase 2 with a real Supabase password-change flow. The Profile sheet now reauthenticates the current account before calling the password update API; it no longer reports success without a server-confirmed change.
- Connected the Profile contact-number save action to the authorized `mobile_update_profile` Supabase RPC. Address and avatar editing remain pending because they require separate supported profile/file contracts.
- Bound the editable Profile contact-number field to the live `mobile_profile_workspace` value instead of the prototype placeholder.
- Connected Student Attendance to the read-only `mobile_attendance_workspace` response for official DTR records, credited period hours and cumulative required/rendered hours. PDF download remains pending.
- Connected Student Journal to the role-scoped `mobile_journal_workspace` response for live entries, claimed hours, review status and remarks. Local draft/edit controls are disabled after live records load until authorized journal revision/submission and proof-upload actions are implemented.
- Removed the misleading demo-credential action and changed password recovery from a false-success mock to an explicit pending workflow.
- Began the secure requirements-document vertical workflow. Added Expo-supported document selection, camera capture and request-ID support; configured a clear camera permission and disabled the unrelated microphone permission.
- Added `src/lib/requirements.js`: student requirement reads use existing RLS-scoped Supabase tables, while uploads and downloads use the existing authenticated `requirement-documents` service. It accepts only PDF/JPG/PNG/DOC/DOCX files up to 10 MB and never creates its own storage bucket or database records.
- Connected the student Requirements tab to live requirement assignments, current submission status, coordinator feedback, file selection, camera capture, protected upload and authorized download. Onboarding and reports remain separate pending workflows.
- Added the Expo lint configuration and its development dependencies so future changes have a project-level quality check.
- Corrected an unrelated extra closing token in `CoordHome.jsx` discovered by that check; it prevented the coordinator dashboard module from parsing.
- Connected the Coordinator Requirements review queue to existing RLS-scoped assignments. It now displays only the latest eligible student submission, supports protected document download, and uses the existing `mobile_review_requirement` action to approve or return a document with server-enforced feedback, audit history and student notification.
- Connected the coordinator Requirement Templates tab to the existing requirement-library contracts: loading the assigned coordinator's library and eligible students, adding templates, versioned edits, recoverable archive, and protected student assignment with duplicate prevention. Report and evaluation templates remain pending workflows.
- Added a native OJTRACK opening splash screen using the supplied `assets/ojtrack-mark.png`, a navy background, and a short fade. The splash now remains visible while the app restores the local Supabase session, avoiding a blank launch state. This requires a new Android/iOS build to verify outside Expo Go.

### Documentation — 1 December 2026

- Added `WEB_TO_MOBILE_COMPLETION_PLAN.md`, a fresh evidence-based comparison of the PHP/MySQL website, prior Supabase mobile implementation and current Expo client. It identifies every web capability’s current mobile state, the remaining work, approval decisions, test matrix, install gates and phase exit criteria. No database record, migration, account or production service was changed by this audit.
- Ran the complete Expo lint check as part of the audit. It currently reports 10 errors and 1 warning in pre-existing login, administrator, coordinator and profile modules; the new completion plan records these as a Phase 1 release blocker rather than claiming a clean project baseline.
- Resolved the recorded lint baseline: moved pagination resets into the user’s filter/search actions, refactored the login sheet animation away from render-time ref access, and fixed the Profile effect dependency. The full Expo lint check now has no outstanding errors or warnings.
- Added Expo’s SDK-compatible development client and `eas.json` profiles for an internal Android development build, an internal preview build and a future production build.
- Linked this local app to the user-owned EAS project, set the Android application identity to `com.xraymun.ojtrackapp`, and created its managed Android signing key. The first internal Android development build was uploaded and queued on 1 December 2026. No Supabase schema, database records or credentials were changed.
- Removed the misleading demo-data fallback from the four role dashboards and from the live attendance, journal, announcement, message and notification screens. Those screens now show a clear loading state, a server error, an official empty state, or confirmed Supabase records; they no longer flash static sample records while live data is loading.
- Removed false-success paths from the student experience. Only the connected requirement-document flow can select, capture, upload and confirm a document. Unconnected onboarding/report submission, attendance PDF, evaluation PDF and similar actions now state that the server workflow is unavailable instead of pretending a file was downloaded, uploaded or submitted.
- Added `ADMIN_MOBILE_PARITY_PLAN.md`, a dedicated web-to-mobile administrator audit and phased implementation plan. It maps the 17 web administrator pages to the current Expo status and the existing Supabase administrator contracts; no data, migration, account or server action was changed during this audit.
- Began Administrator Phase A with `src/lib/admin.js`, the single authenticated, administrator-guarded read boundary for the existing administrator overview, academic-terms and activity-log RPCs. No write RPCs are called and no Supabase records were changed.
- Replaced the Administrator Activity Log sample data and false export success with the existing protected `mobile_admin_activity_workspace` feed. It now has server-side search, actor-role/date filters, bounded paging, loading, error and empty states; export remains explicitly unavailable.
- Replaced the Administrator Accounts sample list with an authenticated, RLS-protected Supabase `users` read. Active/inactive and archived accounts now load with server-side role/search filtering, bounded paging, loading, error and empty states. Prototype status/archive/restore/export controls were removed pending dedicated mutation validation.
- Replaced the Administrator Students sample list with the existing RLS-protected student, active-term enrollment, program, coordinator and company reads. The screen now handles active/archived filtering, search, pagination and no-active-term conditions without showing prototype records; the prototype student editor is no longer reachable from the list.
- Replaced the Administrator Setup sample data with existing protected academic-term and administrator-overview reads. Terms, programs, coordinators and companies now render live loading/error/empty states; local create/edit/activate/archive controls were removed pending mutation validation.
- Enabled the verified single-account activate/deactivate action through the existing `mobile_admin_toggle_user_status` RPC. The app waits for the server result, reloads official records afterward, surfaces failures, prevents self-deactivation in the UI and relies on the server’s own self/archived-account protection and audit entry.
- Added server-confirmed single-account archive and restore through the existing protected RPCs. Both actions require a second explicit confirmation, reload official data after a server result, preserve the server’s self-protection and rely on its linked student/company status and audit behavior. No account was archived or restored during implementation; disposable-account device acceptance remains required.
- Added confirmed bulk account activate, deactivate, archive and restore through the existing protected bulk RPCs. The screen sends only selected IDs, displays the server-returned changed/restored count, reloads official data, requires a second confirmation and clears selection on filter changes. No bulk mutation was run during implementation; disposable-account acceptance remains required.
- Enabled protected academic-term draft creation, draft editing, active-term date adjustment, draft activation and unused-draft deletion through the existing term RPCs. Activation and deletion require second confirmations; activation passes the current active-term ID for stale-state protection and displays the server’s unfinished-enrollment result. No academic term was changed during implementation; disposable-term acceptance remains required.
- Enabled protected Program creation and editing through the existing `mobile_admin_save_program` RPC, including server-validated active/inactive status. The screen waits for a server result and reloads official records; no program was changed during implementation and disposable-program acceptance remains required.
- Enabled protected Coordinator detail editing through the existing `mobile_admin_save_coordinator_details` RPC. The administrator can now open a live coordinator record, load its stored name extensions, edit structured name/contact/coordinator-ID/program details, and receive server-confirmed validation before the official roster reloads. The form explains that a program reassignment can assign eligible unassigned students and that contact email does not alter sign-in email. No coordinator record was changed during implementation; disposable-coordinator acceptance remains required.
- Enabled protected Company detail editing through the existing `mobile_admin_edit_company_with_names` RPC. The live company record now loads stored supervisor name parts/extensions, trainee/OJT counts and account email; it supports server-confirmed company/location/supervisor/contact/status changes and reloads the official list afterward. Account email and passwords remain read-only. MOA upload/download is deliberately still unavailable pending separate private-file device acceptance. No company record was changed during implementation; disposable-company acceptance remains required.
- Enabled protected existing-student profile editing, active-term assignment changes, archive and restore through `mobile_admin_edit_student_profile`, `mobile_admin_assign_student`, `mobile_admin_archive_student` and `mobile_admin_restore_student`. Profile and assignment saves are separate confirmed actions to avoid false all-or-nothing success claims. The assignment form relies on the server for active-term, active-company, coordinator, placement-history and status validation. Creating a new student remains unavailable because it belongs to the separately protected account-provisioning workflow. No student record was changed during implementation; disposable-student acceptance remains required.
- Improved the shared bottom-sheet component used throughout the application. Sheets now animate from the bottom on opening and closing, resize above the Android/iOS keyboard, keep their action footer visible, and retain keyboard-safe scrolling. This applies to login recovery, profile, messages, announcements, administrator, coordinator, supervisor and student sheets without duplicating screen-specific behavior.
- Corrected the student-detail permission failure by removing the direct `users` table read from the modal loader. It now obtains the account name, status and contact email from the existing administrator-only overview RPC and reads only student/enrollment records plus the existing protected name-extension RPC. This preserves the entered email on profile saves without bypassing Supabase RLS.
- Added the protected administrator account-creation entry point. It loads existing server-approved academic options, supports Student, Coordinator, Company and Administrator role payloads, verifies the current administrator password through the existing `account-lifecycle` Edge Function, and shows the returned single-use setup code only after a server-confirmed create result. No account was created during implementation; disposable-account device acceptance remains required.
- Removed the remaining legacy Administrator Student Edit local-data mutation route. Any old navigation link now directs the administrator to the official Students list rather than writing a demo student, assignment or archive state to device storage.
- Connected administrator/coordinator announcement creation and editing to the existing protected announcement RPCs. Official feeds refresh after a confirmed server response; attachment handling remains unavailable until the separate private-file workflow is connected.
- Added server-confirmed announcement archiving with a second explicit confirmation. Archived announcements are removed from the active feed only after the protected archive RPC succeeds; local "unpublish" behavior was removed.
- Added the administrator-only protected announcement archive view and restore action. Restoring requires a second explicit confirmation, returns the post to the official active feed after server confirmation, and leaves attachment handling outside this change.
- Added Company MOA controls to the live administrator Company details sheet. Administrators can choose a validated PDF/DOC/DOCX file up to 10 MB, send it through the existing private ticket/upload/commit workflow, and open the current MOA only through a fresh authorized download link. No MOA was uploaded during implementation; device acceptance remains required.
- Added protected announcement attachment selection and upload. The announcement is server-created or updated first, then each selected file is uploaded through the existing private ticket flow and linked by the dedicated announcement attachment RPC. Form validation still runs before upload; no public URL or local-only file-success path is used.

### Verified

- The updated Android Expo bundle completed successfully after the login animation, assets, draggable sheet and keyboard/background changes.
- Login-screen and shared-field source syntax was validated after the affected changes.
- Supabase integration source syntax was validated and an Android Expo export completed with the configured client packages.
- The old mobile project's read-only Supabase preflight completed successfully against the existing project.
- Installed SDK-58-compatible `expo-document-picker`, `expo-image-picker` and `expo-crypto` modules. Device upload/download behavior still requires signed-in Android/iOS acceptance testing against a real assigned requirement; no test file or production record was created during implementation.

### Known limitations

- The application is a mixed live/prototype client. Sign-in, profile basics, several read-only workspaces and the student requirement-document workflow use the existing Supabase backend; many role workflows still use mock data or deliberately disabled mutations.
- Supabase is the approved mobile backend. The PHP/MySQL website coexistence/cutover decision remains pending for production release.
- Password recovery, profile avatar/address changes, onboarding completion, coordinator requirement authoring/review, reports and the remaining workflow mutations are still pending.
- The full-project lint check passes with no errors or warnings. Native installed-device acceptance, including the real splash screen, remains pending until the queued development build finishes and is installed.
- The full-project lint check passes after the live-data integrity changes. Installed-build acceptance must verify the loading, error, empty and successful requirement-document states using an authorized test account.

## Documentation rules

For every future implementation change, record:

1. **What changed** — feature, UI, API, data, asset, dependency or configuration.
2. **Why** — user requirement, defect, security issue or roadmap phase.
3. **Affected files/modules** — enough to locate the implementation.
4. **Verification** — commands, device checks or tests actually run, including failures/limitations.
5. **Roadmap status** — phase/milestone moved forward, blocked or still pending.
6. **Migration/release notes** — required whenever the change affects API contracts, data, files, environment variables, permissions or builds.

Do not mark a phase complete merely because a screen renders. A phase is complete only when its roadmap exit criteria and required acceptance checks have passed.
