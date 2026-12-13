const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_PROFILE_WORKSPACE_MESSAGE,
  parseProfileWorkspace,
  parseProfileWorkspaceResponse,
} = require('./profileWorkspaceContract');

test('profile workspace preserves fields consumed by Profile for all supported roles', () => {
  const data = {
    contact_number: '+1 555 0100',
    login_email: 'user@example.test',
    student_id_no: 'ST-100',
    program_code: 'CS',
    program_name: 'Computer Science',
    year_level: '4',
    coordinator_name: 'Coordinator',
    company_name: 'Example Company',
    required_hours: 480,
    coordinator_id_no: 'CO-1',
    department: 'Engineering',
    trainee_count: 12,
    unconsumed_field: { preserved: true },
  };

  assert.strictEqual(parseProfileWorkspace(data), data);
});

test('profile workspace accepts omitted and null role-specific fields', () => {
  const data = { contact_number: null, department: null, trainee_count: null };
  assert.strictEqual(parseProfileWorkspace(data), data);
});

test('profile workspace rejects non-object and array responses', () => {
  for (const data of [null, [], 'profile', 1]) {
    assert.throws(() => parseProfileWorkspace(data), {
      message: INVALID_PROFILE_WORKSPACE_MESSAGE,
    });
  }
});

test('profile workspace rejects invalid consumed text and display scalar fields', () => {
  for (const data of [
    { login_email: {} },
    { contact_number: false },
    { student_id_no: ['ST-100'] },
    { required_hours: {} },
    { trainee_count: Infinity },
  ]) {
    assert.throws(() => parseProfileWorkspace(data), {
      message: INVALID_PROFILE_WORKSPACE_MESSAGE,
    });
  }
});

test('profile workspace RPC errors use a generic message without server details', () => {
  assert.throws(
    () => parseProfileWorkspaceResponse({ data: {}, error: { message: 'internal detail' } }),
    { message: INVALID_PROFILE_WORKSPACE_MESSAGE },
  );
});
