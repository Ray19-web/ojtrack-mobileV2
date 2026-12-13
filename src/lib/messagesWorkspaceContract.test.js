const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_MESSAGES_WORKSPACE_MESSAGE,
  parseThreadsWorkspace,
  parseMessageContacts,
  parseMessagePage,
  parseMessageReceipts,
  parseOpenedMessageThread,
  parseMessagesWorkspaceResponse,
} = require('./messagesWorkspaceContract');

test('message workspace parsers accept consumed fields and preserve unrelated properties', () => {
  const inbox = { items: [{ id: 8, title: 'Team', thread_type: 'group', latest_message: 'Hello', updated_at: 'today', unread_count: 2, extra: true }], extra: true };
  const contacts = { can_create_group: true, contacts: [{ user_id: 'u1', name: 'Alex', subtitle: 'Staff', role: 'coordinator' }] };
  const page = { messages: [{ id: 5, mine: false, message: 'Hi', sent_at: 'today' }] };
  const receipts = [{ id: 6, read_by: ['u1'], recipient_count: 2 }];
  const opened = { thread_id: 11, extra: true };

  assert.strictEqual(parseThreadsWorkspace(inbox), inbox);
  assert.strictEqual(parseMessageContacts(contacts), contacts);
  assert.strictEqual(parseMessagePage(page), page);
  assert.strictEqual(parseMessageReceipts(receipts), receipts);
  assert.strictEqual(parseOpenedMessageThread(opened), opened);
});

test('message parsers accept empty lists and nullable optional consumed fields', () => {
  assert.deepEqual(parseThreadsWorkspace({ items: [] }).items, []);
  assert.deepEqual(parseMessageContacts({ contacts: [] }).contacts, []);
  assert.deepEqual(parseMessagePage({ messages: [] }).messages, []);
  assert.deepEqual(parseMessageReceipts([]), []);
  assert.doesNotThrow(() => parseThreadsWorkspace({ items: [{ id: '1', title: '', thread_type: 'direct', latest_message: null, updated_at: null, unread_count: '0' }] }));
  assert.doesNotThrow(() => parseMessageContacts({ contacts: [{ user_id: 1, name: 'Alex', subtitle: null, role: null }] }));
  assert.doesNotThrow(() => parseMessagePage({ messages: [{ id: '1', mine: true, message: 'Hi', sent_at: null }] }));
  assert.doesNotThrow(() => parseMessageReceipts([{ id: 1, read_by: null, recipient_count: null }]));
});

test('message parsers reject malformed envelopes and consumed field shapes', () => {
  const invalidCases = [
    () => parseThreadsWorkspace(null),
    () => parseThreadsWorkspace({ items: {} }),
    () => parseThreadsWorkspace({ items: [{ id: {}, title: '', thread_type: 'direct' }] }),
    () => parseThreadsWorkspace({ items: [{ id: 1, title: 2, thread_type: 'direct' }] }),
    () => parseThreadsWorkspace({ items: [{ id: 1, title: '', thread_type: 'direct', unread_count: Infinity }] }),
    () => parseMessageContacts({ contacts: {} }),
    () => parseMessageContacts({ contacts: [{ user_id: 1, name: 'Alex' }], can_create_group: 'true' }),
    () => parseMessageContacts({ contacts: [{ user_id: 1, name: null }] }),
    () => parseMessagePage({ messages: null }),
    () => parseMessagePage({ messages: [{ id: 1, mine: 0, message: 'Hi' }] }),
    () => parseMessagePage({ messages: [{ id: 1, mine: false, message: {} }] }),
    () => parseMessageReceipts({}),
    () => parseMessageReceipts([{ id: 1, read_by: {}, recipient_count: 1 }]),
    () => parseMessageReceipts([{ id: 1, recipient_count: '2' }]),
    () => parseOpenedMessageThread({}),
    () => parseOpenedMessageThread({ thread_id: {} }),
  ];

  for (const parse of invalidCases) {
    assert.throws(parse, { message: INVALID_MESSAGES_WORKSPACE_MESSAGE });
  }
});

test('message response parser validates successful data and preserves RPC error behavior', () => {
  const data = { messages: [] };
  assert.strictEqual(parseMessagesWorkspaceResponse({ data, error: null }, parseMessagePage), data);
  assert.throws(
    () => parseMessagesWorkspaceResponse({ data: null, error: { message: 'RPC failed' } }, parseMessagePage),
    { message: 'RPC failed' },
  );
  assert.throws(
    () => parseMessagesWorkspaceResponse({ data: null, error: null }, parseMessagePage),
    { message: INVALID_MESSAGES_WORKSPACE_MESSAGE },
  );
});
