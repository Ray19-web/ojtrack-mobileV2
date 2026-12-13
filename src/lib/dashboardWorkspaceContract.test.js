const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_DASHBOARD_WORKSPACE_MESSAGE,
  parseDashboardWorkspace,
  parseDashboardWorkspaceResponse,
} = require('./dashboardWorkspaceContract');

test('dashboard workspace accepts fields consumed by each role and preserves unrelated fields', () => {
  const examples = [
    { role: 'student', rendered_hours: 120, required_hours: '480', progress_pct: 25, remaining_hours: 360 },
    { role: 'company', company_name: 'Example', stats: { eligible_certificates: 1, pending_evaluations: 2, assigned_trainees: 3 }, trainees_progress: [{ id: 1, student_id: 'S-1', name: 'Student', ojt_status: 'ongoing', rendered_hours: '120', rendered: 120, required_hours: 480, required: '480', progress_pct: 25 }] },
    { role: 'coordinator', term_name: 'Term', stats: { placed_students: 1, assigned_students: 2, pending_requirements: 3, pending_reports: 4, pending_journals: 5 }, student_hours: [{ id: 1, student_id: 'S-1', name: 'Student', rendered_hours: 120, required_hours: 480, rendered: 120, required: 480, progress_pct: 25 }] },
    { role: 'admin', stats: { students: 10, placed_students: 2, active_accounts: 3, active_companies: 4, active_coordinators: 5, active_programs: 6 }, admin_analytics: { ojt_status_bars: { total_enrollments: 10, total_students: 9, ongoing: 2 } }, ojt_status_bars: { total_enrollments: 10, ongoing: 2 }, recent_activity: [{ id: 1, details: 'Updated', action: 'Update', actor: 'Admin', created_at: '2026-12-02' }] },
  ];

  for (const data of examples) {
    data.unconsumed_field = { retained: true };
    assert.strictEqual(parseDashboardWorkspace(data), data);
  }
});

test('dashboard workspace accepts omitted nullable consumed fields and empty role data', () => {
  for (const data of [
    { role: 'student' },
    { role: 'company', company_name: null, stats: null, trainees_progress: null },
    { role: 'coordinator', term_name: null, stats: null, student_hours: [] },
    { role: 'admin', stats: null, recent_activity: [] },
  ]) {
    assert.strictEqual(parseDashboardWorkspace(data), data);
  }
});

test('dashboard workspace rejects malformed roles, records, arrays and consumed values', () => {
  for (const data of [
    null,
    [],
    { role: 'unknown' },
    { role: 'student', progress_pct: Infinity },
    { role: 'company', trainees_progress: {} },
    { role: 'company', stats: [] },
    { role: 'company', trainees_progress: [null] },
    { role: 'company', trainees_progress: [{ name: {} }] },
    { role: 'coordinator', student_hours: [{ rendered_hours: 'not a number' }] },
    { role: 'admin', recent_activity: [{ id: {} }] },
    { role: 'admin', admin_analytics: { ojt_status_bars: [] } },
  ]) {
    assert.throws(() => parseDashboardWorkspace(data), {
      message: INVALID_DASHBOARD_WORKSPACE_MESSAGE,
    });
  }
});

test('dashboard workspace response validates successful RPC data', () => {
  const data = { role: 'student', extra: 'preserved' };
  assert.strictEqual(parseDashboardWorkspaceResponse({ data, error: null }), data);
});
