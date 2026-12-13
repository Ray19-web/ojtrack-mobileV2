# Administrator mobile parity plan

## Scope and rule

This plan covers only the administrator area of the OJTRACK web application and the Expo mobile application. Its purpose is **functional parity against the existing populated Supabase project used by `../../mobile`**, not visual copying and not MySQL/Supabase synchronization.

The PHP website remains a separate MySQL system. A mobile change is not automatically visible on the web site. Do not claim "in sync" until the project owner approves a production coexistence/cutover policy. Never create a replacement Supabase project, replay migrations, reset data, or use real institutional accounts for testing without explicit approval.

## Audit result — 1 December 2026

| Web administrator capability | Web source | Current Expo status | Existing Supabase contract evidence | Mobile work required |
| --- | --- | --- | --- | --- |
| Dashboard analytics | `admin/dashboard.php` | Partial read-only dashboard | `mobile_dashboard_workspace`, `mobile_admin_dashboard_analytics`, `mobile_admin_overview` | Validate all counts and remove any remaining static labels/counts. |
| Account list, filters, status, archive/restore, bulk actions | `admin/users.php`, `admin/archived-users.php` | Prototype local-only state | `mobile_admin_overview`, `mobile_admin_toggle_user_status`, `mobile_admin_archive_user`, `mobile_admin_restore_user`, `mobile_admin_bulk_user_action`, `mobile_admin_bulk_restore_users` | Replace `ACCOUNT_LIST`, add pagination/filter/error/retry, confirmations and server-result refresh. |
| Student list, create/edit/archive/restore | `admin/students.php` | Prototype local-only state | `mobile_admin_overview`, `mobile_admin_edit_user_with_names`, `mobile_admin_assign_student`, `mobile_admin_archive_student`, `mobile_admin_restore_student` | Replace static student/program/company/coordinator choices; preserve validation and assignment rules. |
| Programs | `admin/programs.php` | Prototype local-only state | `mobile_admin_save_program`, `mobile_admin_toggle_program_status`, `mobile_admin_bulk_set_program_status`, `mobile_admin_program_counts` | Add real loading, create/edit, activate/deactivate and conflict messages. |
| Coordinators | `admin/coordinators.php` | Prototype local-only state | `mobile_admin_edit_coordinator`, `mobile_admin_save_coordinator_details` | Load real roster/options; preserve program reassignment and account-life-cycle constraints. |
| Companies and MOA | `admin/companies.php`, `admin/moa.php`, `admin/moa-document.php` | Prototype local-only state / MOA absent | `mobile_admin_edit_company`, `mobile_admin_edit_company_with_names`, `mobile_admin_toggle_company_status`; earlier project includes company-MOA migration | Connect company data/status first; audit and approve the exact MOA/file contract before adding uploads. |
| Academic terms and rollover | `admin/academic-terms.php` | Prototype local-only state | `mobile_admin_terms_workspace`, `mobile_admin_save_term`, `mobile_admin_activate_term`, `mobile_admin_delete_term` | Implement draft/edit/activate/delete with explicit rollover confirmation and stale-active-term handling. |
| Placements and assignments | `admin/assignments.php` | Missing | `mobile_admin_assign_student` and admin overview data | Implement after students, companies, coordinators and active term are live. |
| Activity audit | `admin/activity.php` | Prototype data and false export success | `mobile_admin_activity_workspace` | Load/filter/paginate server audit entries; do not show export until a real server/export contract exists. |
| Announcements, attendance, evaluations, certificates | respective `admin/*.php` pages | Reuse shared/prototype pages; not admin-complete | Existing feature-specific contracts require audit | Keep visibly unavailable until each feature’s role and record rules are verified. |

## Delivery phases

### Admin Phase A — safe data boundary (first)

- Create `src/lib/admin.js` as the sole mobile wrapper for existing administrator RPCs.
- Add response normalization, request timeouts, server-error mapping and a refresh/version mechanism.
- Implement an administrator-only `mobile_admin_overview` read. Every admin screen must show loading, error or official empty state—not `src/data/*` records.
- Verify an active administrator cannot alter their own account status and that unauthorized roles receive server denial.

**Exit proof:** read-only test with an approved administrator account; no mobile write has occurred; all admin screens have no demo fallback.

### Admin Phase B — accounts and audit safety

- Replace Account and Archived Account prototype lists with official filtered/paginated rows.
- Add per-account activate/deactivate/archive/restore actions with confirmations and server refresh.
- Add bulk status/archive/restore only through the existing server RPCs, with returned success/error counts.
- Replace Activity Log sample data with `mobile_admin_activity_workspace`; add role/date/search filters that match the server contract.
- Remove every fake “exported” success message. Export remains unavailable until a real export endpoint exists.

**Exit proof:** approved test accounts demonstrate allowed and refused actions, bulk partial-failure behavior, audit row creation, refresh and sign-in blocking.

### Admin Phase C — academic foundation

- Replace programs, coordinators and companies with official workspace data and server mutations.
- Implement real academic-term draft, edit, delete and activation flows through their existing RPCs.
- Require clear rollover confirmation and render the server’s unfinished-enrollment result.
- Do not add MOA uploads until the exact private file contract is verified in the populated Supabase project.

**Current implementation:** live terms, programs, coordinators and companies are connected. Program, term, coordinator and company writes await disposable-record acceptance; company MOA documents remain unavailable pending dedicated private-file acceptance.

**Exit proof:** a disposable approved term/program/company/coordinator lifecycle passes; records refresh from the server and audit entries are visible.

### Admin Phase D — students and placements

- Replace Student list and Student Edit static data with authorized server data/options.
- Implement create/edit/archive/restore through the existing account and student contracts.
- Implement placement assignment only after Phase C proves the active term, eligible coordinator and active company options.
- Protect historical enrollments; never mutate prior-term records as a side effect of a current assignment.

**Exit proof:** one approved synthetic student can be created, assigned, updated, archived and restored; negative validation and authorization cases pass.

**Current implementation:** student-account creation performs local preflight validation for optional email format and positive required training hours before invoking the protected account-provisioning workflow. Existing-student assignment edits also reject non-numeric, zero or negative required hours before invoking the protected assignment workflow. The server remains authoritative; disposable-record validation and authorization acceptance is still required.

### Admin Phase E — remaining administrator oversight

- Add read-only admin views for attendance, evaluations, certificates and announcements first.
- Implement only contracts that exist, are RLS-protected and have passed permission/retry tests.
- Add MOA workflow, exports and document downloads only after separately documented storage and retention approval.

**Exit proof:** all administrator navigation points either perform a verified server workflow or visibly explain that the controlled workflow is not yet released.

## Non-negotiable acceptance checklist

- Every mutation receives a confirmed server result before the UI says it succeeded.
- No screen falls back to demo data after an authenticated request fails or is still loading.
- All lists have loading, empty, error and retry states; writes have busy, success and error states.
- All protected actions are validated using an administrator account and a non-administrator account.
- Each administrator mutation creates or is traceable to an official audit record where the backend supports it.
- Every phase is logged in `CHANGELOG.md` and `IMPLEMENTATION_ROADMAP.md` with evidence.

## Next implementation task

**Completed up to 11 December 2026:** Admin Dashboard exact-tab routing, Students floating `+ Add` + validation (`adminStudentValidation.js`), Setup 4-tab floating `+ Add` + search/filter + validation (`adminSetupValidation.js`), User accounts `fetchAdminAccounts` RLS fix + status filter + context-aware bulk selection, Announcements floating `+ Add` / search / filter / card layout / inline attachments, and Modal Notifications with unread polling.

**Remaining Admin pages/features to implement phase by phase (Admin Phase E):**
1. **Admin Attendance Oversight** (`admin/attendance.php`) — Read-only attendance/DTR records with date/program/company filters.
2. **Admin Evaluations Oversight** (`admin/evaluations.php`) — Read-only evaluation results and completion status across programs/companies.
3. **Admin Certificates Oversight** (`admin/certificates.php`) — Read-only issued certificates list and snapshot details.
4. **Admin Reports & Exports** (`admin/reports-exports.php`) — Read-only report oversight (without unverified file exports until approved).
