const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_NOTIFICATIONS_WORKSPACE_MESSAGE,
  parseNotificationsWorkspace,
  parseNotificationsWorkspaceResponse,
} = require('./notificationsWorkspaceContract');

test('notifications workspace accepts the fields consumed by the screen and preserves extra fields', () => {
  const data = {
    items: [{
      id: 12,
      notif_type: 'info',
      message: 'A new update',
      created_at: '2026-12-02T00:00:00Z',
      is_read: false,
      link: '/announcements',
      extra: true,
    }],
    extra: 'preserved',
  };
  assert.strictEqual(parseNotificationsWorkspace(data), data);
});

test('notifications workspace accepts empty items and omitted or nullable consumed fields', () => {
  for (const data of [
    { items: [] },
    { items: [{}] },
    { items: [{ id: null, notif_type: null, message: null, created_at: null, is_read: null, link: null }] },
    { items: [{ id: 'notice-1', is_read: 1 }] },
  ]) {
    assert.strictEqual(parseNotificationsWorkspace(data), data);
  }
});

test('notifications workspace rejects malformed response and consumed field shapes', () => {
  for (const data of [
    null,
    [],
    {},
    { items: null },
    { items: {} },
    { items: [null] },
    { items: [{ id: {} }] },
    { items: [{ notif_type: 1 }] },
    { items: [{ message: {} }] },
    { items: [{ created_at: 1 }] },
    { items: [{ is_read: 'false' }] },
    { items: [{ is_read: Infinity }] },
    { items: [{ link: [] }] },
  ]) {
    assert.throws(() => parseNotificationsWorkspace(data), {
      message: INVALID_NOTIFICATIONS_WORKSPACE_MESSAGE,
    });
  }
});

test('notifications workspace response validates successful RPC data', () => {
  const data = { items: [] };
  assert.strictEqual(parseNotificationsWorkspaceResponse({ data, error: null }), data);
});

test('notifications workspace response preserves RPC error behavior', () => {
  assert.throws(
    () => parseNotificationsWorkspaceResponse({ data: null, error: { message: 'RPC failed' } }),
    { message: 'RPC failed' },
  );
});
