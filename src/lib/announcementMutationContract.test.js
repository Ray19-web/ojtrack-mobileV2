const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_ANNOUNCEMENT_MUTATION_MESSAGE,
  parseAnnouncementMutationResponse,
} = require('./announcementMutationContract');

test('announcement creation response accepts an ID and preserves extra fields', () => {
  const data = { id: 12, created_at: '2026-12-02T00:00:00Z', extra: true };
  assert.strictEqual(parseAnnouncementMutationResponse({ data, error: null }), data);
});

test('announcement creation response accepts string IDs', () => {
  const data = { id: 'announcement-1' };
  assert.strictEqual(parseAnnouncementMutationResponse({ data, error: null }), data);
});

test('announcement creation response rejects missing or malformed IDs', () => {
  for (const data of [
    null,
    [],
    {},
    { id: null },
    { id: {} },
    { id: Infinity },
  ]) {
    assert.throws(
      () => parseAnnouncementMutationResponse({ data, error: null }),
      { message: INVALID_ANNOUNCEMENT_MUTATION_MESSAGE },
    );
  }
});

test('announcement creation response preserves RPC error behavior', () => {
  assert.throws(
    () => parseAnnouncementMutationResponse({ data: null, error: { message: 'RPC failed' } }),
    { message: 'RPC failed' },
  );
});
