const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_ANNOUNCEMENTS_WORKSPACE_MESSAGE,
  parseAnnouncementsWorkspace,
  parseAnnouncementsWorkspaceResponse,
} = require('./announcementsWorkspaceContract');

test('announcements workspace accepts the fields consumed by the screen and preserves extra fields', () => {
  const data = {
    feed: [{
      id: 12,
      title: 'Office update',
      body: 'The office will close early.',
      author_name: 'OJT Office',
      created_at: '2026-12-02T00:00:00Z',
      target: 'all',
      is_active: true,
      extra: true,
    }],
    extra: 'preserved',
  };
  assert.strictEqual(parseAnnouncementsWorkspace(data), data);
});

test('announcements workspace accepts an empty feed and nullable optional fields', () => {
  for (const data of [
    { feed: [] },
    { feed: [{ id: 'notice-1', title: '', body: '', created_at: '', is_active: 0 }] },
    { feed: [{ id: 1, title: 'Update', body: 'Text', created_at: 'today', author_name: null, target: null, is_active: false }] },
  ]) {
    assert.strictEqual(parseAnnouncementsWorkspace(data), data);
  }
});

test('announcements workspace rejects malformed response and consumed field shapes', () => {
  for (const data of [
    null,
    [],
    {},
    { feed: null },
    { feed: {} },
    { feed: [null] },
    { feed: [{ title: 'Update', body: 'Text', created_at: 'today', is_active: true }] },
    { feed: [{ id: {}, title: 'Update', body: 'Text', created_at: 'today', is_active: true }] },
    { feed: [{ id: 1, title: {}, body: 'Text', created_at: 'today', is_active: true }] },
    { feed: [{ id: 1, title: 'Update', body: [], created_at: 'today', is_active: true }] },
    { feed: [{ id: 1, title: 'Update', body: 'Text', created_at: 1, is_active: true }] },
    { feed: [{ id: 1, title: 'Update', body: 'Text', created_at: 'today', author_name: 1, is_active: true }] },
    { feed: [{ id: 1, title: 'Update', body: 'Text', created_at: 'today', target: {}, is_active: true }] },
    { feed: [{ id: 1, title: 'Update', body: 'Text', created_at: 'today', is_active: 'true' }] },
    { feed: [{ id: 1, title: 'Update', body: 'Text', created_at: 'today', is_active: Infinity }] },
  ]) {
    assert.throws(() => parseAnnouncementsWorkspace(data), {
      message: INVALID_ANNOUNCEMENTS_WORKSPACE_MESSAGE,
    });
  }
});

test('announcements workspace response validates successful RPC data', () => {
  const data = { feed: [] };
  assert.strictEqual(parseAnnouncementsWorkspaceResponse({ data, error: null }), data);
});

test('announcements workspace response preserves RPC error behavior', () => {
  assert.throws(
    () => parseAnnouncementsWorkspaceResponse({ data: null, error: { message: 'RPC failed' } }),
    { message: 'RPC failed' },
  );
});
