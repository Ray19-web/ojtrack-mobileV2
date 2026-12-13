const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_JOURNAL_WORKSPACE_MESSAGE,
  parseJournalWorkspace,
  parseJournalWorkspaceResponse,
} = require('./journalWorkspaceContract');

test('journal workspace accepts fields consumed by student, coordinator and dashboard screens', () => {
  const data = {
    summary: { pending: '2', unrelated: true },
    entries: [{
      id: 8,
      revision_id: 17,
      entry_date: '2026-12-01',
      activities: 'Completed the assigned tasks.',
      learnings: 'Learned about testing.',
      challenges: null,
      claimed_minutes: '60',
      status: 'submitted',
      review_notes: null,
      submitted_at: '2026-12-02T10:00:00Z',
      student_name: 'Student Name',
      student_id_no: '2022-01234',
      revisions: [{ revision_no: 1, status: 'submitted', review_notes: null }],
      unrelated: true,
    }],
    unrelated: true,
  };

  assert.strictEqual(parseJournalWorkspace(data), data);
});

test('journal workspace accepts empty entries and optional summary and revision fields', () => {
  assert.deepEqual(parseJournalWorkspace({ entries: [] }), { entries: [] });
  assert.doesNotThrow(() => parseJournalWorkspace({
    summary: null,
    entries: [{
      id: 'day-1',
      entry_date: '2026-12-01',
      activities: '',
      status: 'draft',
      claimed_minutes: null,
      revisions: null,
    }],
  }));
});

test('journal workspace rejects malformed consumed values and submitted rows without revision ids', () => {
  for (const data of [
    null,
    [],
    {},
    { entries: {} },
    { entries: [null] },
    { entries: [{ id: {}, entry_date: '2026-12-01', activities: '', status: 'draft' }] },
    { entries: [{ id: 1, entry_date: null, activities: '', status: 'draft' }] },
    { entries: [{ id: 1, entry_date: '2026-12-01', activities: 4, status: 'draft' }] },
    { entries: [{ id: 1, entry_date: '2026-12-01', activities: '', status: 'draft', claimed_minutes: Infinity }] },
    { entries: [{ id: 1, entry_date: '2026-12-01', activities: '', status: 'submitted' }] },
    { entries: [{ id: 1, entry_date: '2026-12-01', activities: '', status: 'draft', revisions: {} }] },
    { entries: [{ id: 1, entry_date: '2026-12-01', activities: '', status: 'draft', revisions: [null] }] },
    { entries: [{ id: 1, entry_date: '2026-12-01', activities: '', status: 'draft', revisions: [{ revision_no: 1, status: 2 }] }] },
    { entries: [], summary: [] },
    { entries: [], summary: { pending: ' ' } },
  ]) {
    assert.throws(() => parseJournalWorkspace(data), {
      message: INVALID_JOURNAL_WORKSPACE_MESSAGE,
    });
  }
});

test('journal response validation preserves RPC errors and rejects malformed successes', () => {
  const data = { entries: [] };
  assert.strictEqual(parseJournalWorkspaceResponse({ data, error: null }), data);
  assert.throws(
    () => parseJournalWorkspaceResponse({ data: null, error: { message: 'RPC failed' } }),
    { message: 'RPC failed' },
  );
  assert.throws(
    () => parseJournalWorkspaceResponse({ data: null, error: null }),
    { message: INVALID_JOURNAL_WORKSPACE_MESSAGE },
  );
});
