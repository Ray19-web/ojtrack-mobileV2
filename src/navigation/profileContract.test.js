const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_PROFILE_MESSAGE,
  parseAuthenticatedProfile,
  parseAuthenticatedProfileResponse,
} = require('./profileContract');

test('authenticated profile accepts each server role and preserves other fields', () => {
  for (const role of ['student', 'coordinator', 'admin']) {
    const data = { id: 'user-1', role, display_name: 'Example User' };
    assert.deepEqual(parseAuthenticatedProfile(data), data);
  }
});

test('authenticated company profile maps to the existing supervisor UI role', () => {
  assert.deepEqual(
    parseAuthenticatedProfile({ id: 'user-2', role: 'company', display_name: 'Example Company' }),
    { id: 'user-2', role: 'supervisor', display_name: 'Example Company' },
  );
});

test('authenticated profile rejects non-record, missing-role, and unsupported-role responses', () => {
  for (const data of [
    null,
    [],
    'student',
    1,
    {},
    { role: null },
    { role: 'Supervisor' },
    { role: 'unknown' },
  ]) {
    assert.throws(() => parseAuthenticatedProfile(data), {
      message: INVALID_PROFILE_MESSAGE,
    });
  }
});

test('authenticated profile rejects an inherited role field', () => {
  const data = Object.create({ role: 'admin' });
  assert.throws(() => parseAuthenticatedProfile(data), {
    message: INVALID_PROFILE_MESSAGE,
  });
});

test('authenticated profile RPC errors use the safe sign-in message without exposing server details', () => {
  assert.throws(
    () => parseAuthenticatedProfileResponse({ data: { role: 'admin' }, error: { message: 'internal detail' } }),
    { message: INVALID_PROFILE_MESSAGE },
  );
});

test('authenticated profile response parses valid data when the RPC succeeds', () => {
  const data = { id: 'user-3', role: 'student', display_name: 'Example Student' };
  assert.deepEqual(parseAuthenticatedProfileResponse({ data, error: null }), data);
});
