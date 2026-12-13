const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_ATTENDANCE_WORKSPACE_MESSAGE,
  parseAttendanceWorkspace,
  parseAttendanceWorkspaceResponse,
} = require('./attendanceWorkspaceContract');

test('attendance workspace accepts screen-consumed student and company fields and preserves extras', () => {
  const data = {
    date: '2026-12-02',
    records: [
      { date: '2026-12-01', morning_in: '08:00', morning_out: '12:00', afternoon_in: false, afternoon_out: null, hours_rendered: '4', credited_minutes: 240, student_id: 17, time_in: '08:00', time_out: '12:00', extra: true },
    ],
    summary: { period_hours: '4', rendered_hours: 80, required_hours: 500, extra: true },
    trainees: [{ student_id: '17', name: 'Alex', student_id_no: 'S-17', ojt_status: 'ongoing', rendered_hours: '80', extra: true }],
    extra: 'preserved',
  };

  assert.strictEqual(parseAttendanceWorkspace(data), data);
});

test('attendance workspace accepts empty lists and nullable optional consumed fields', () => {
  const data = {
    records: [],
    trainees: [],
    summary: null,
    date: null,
  };
  assert.strictEqual(parseAttendanceWorkspace(data), data);
  assert.strictEqual(parseAttendanceWorkspace({ records: [{}] }).records.length, 1);
});

test('attendance workspace rejects malformed envelopes and consumed field shapes', () => {
  for (const data of [
    null,
    [],
    {},
    { records: {} },
    { records: [null] },
    { records: [{ date: 12 }] },
    { records: [{ hours_rendered: Infinity }] },
    { records: [{ credited_minutes: ' ' }] },
    { records: [{ student_id: 'not-an-id' }] },
    { records: [], trainees: {} },
    { records: [], trainees: [{ name: 7 }] },
    { records: [], trainees: [{ student_id: 0 }] },
    { records: [], summary: [] },
    { records: [], summary: { required_hours: {} } },
    { records: [], date: 20261202 },
  ]) {
    assert.throws(() => parseAttendanceWorkspace(data), {
      message: INVALID_ATTENDANCE_WORKSPACE_MESSAGE,
    });
  }
});

test('attendance workspace response validates successful data and preserves RPC errors', () => {
  const data = { records: [] };
  assert.strictEqual(parseAttendanceWorkspaceResponse({ data, error: null }), data);
  assert.throws(
    () => parseAttendanceWorkspaceResponse({ data: null, error: { message: 'RPC failed' } }),
    { message: 'RPC failed' },
  );
  assert.throws(
    () => parseAttendanceWorkspaceResponse({ data: null, error: null }),
    { message: INVALID_ATTENDANCE_WORKSPACE_MESSAGE },
  );
});
