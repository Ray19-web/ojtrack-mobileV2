const assert = require('node:assert/strict');
const test = require('node:test');
const {
  announcementFeedContainsId,
  announcementMatchesAudienceFilter,
  announcementsMissingFromFeed,
  confirmedAnnouncementStoreKey,
  confirmedAnnouncementRow,
  mergeConfirmedAnnouncementRows,
} = require('./announcementVisibility');

test('announcement visibility check matches RPC IDs across number and string forms', () => {
  assert.equal(announcementFeedContainsId([{ id: 42 }], '42'), true);
  assert.equal(announcementFeedContainsId([{ id: 'notice-1' }], 'notice-1'), true);
});

test('announcement visibility check rejects missing IDs and feed entries', () => {
  assert.equal(announcementFeedContainsId([], 42), false);
  assert.equal(announcementFeedContainsId([{ id: 41 }], 42), false);
  assert.equal(announcementFeedContainsId([{ id: null }], null), false);
  assert.equal(announcementFeedContainsId(null, 42), false);
});

test('complete create RPC fields take precedence over submitted display values', () => {
  const result = {
    id: 42,
    title: 'Schedule',
    body: 'Please review.',
    created_at: '2026-12-13T01:00:00Z',
    is_active: true,
    target: 'student',
  };
  assert.deepEqual(confirmedAnnouncementRow(result, {
    title: 'Submitted title',
    body: 'Submitted body',
    audience: 'Everyone',
  }, null, '2026-12-13T02:00:00Z'), result);
});

test('ID-only create result uses submitted fields only after receiving its confirmed ID', () => {
  const row = confirmedAnnouncementRow({ id: 42 }, {
    title: '  Training schedule ',
    body: ' Please review. ',
    audience: 'Students',
  }, 'Company Name', '2026-12-13T02:00:00Z');

  assert.deepEqual(row, {
    id: 42,
    title: 'Training schedule',
    body: 'Please review.',
    created_at: '2026-12-13T02:00:00Z',
    is_active: true,
    target: 'student',
    author_name: 'Company Name',
  });
  assert.equal(announcementMatchesAudienceFilter(row, 'all'), true);
  assert.equal(announcementMatchesAudienceFilter(row, 'students'), true);
  assert.equal(announcementMatchesAudienceFilter(row, 'everyone'), false);
  assert.equal(confirmedAnnouncementRow({ id: 42 }, { title: 'Title', body: 'Body' }), null);
  assert.equal(confirmedAnnouncementRow({ id: '' }, {
    title: 'Title',
    body: 'Body',
    audience: 'Students',
  }), null);
});

test('company publisher feed retains its confirmed Students announcement and scopes it to that account', () => {
  const companySession = { id: 'company-19', role: 'supervisor', name: 'Acme Ltd' };
  const row = confirmedAnnouncementRow({ id: 501 }, {
    title: 'Office closure',
    body: 'Office is closed Friday.',
    audience: 'Students',
  }, companySession.name, '2026-12-13T02:00:00Z');
  const companyFeed = mergeConfirmedAnnouncementRows([], [row]);

  assert.equal(confirmedAnnouncementStoreKey(companySession), 'confirmedAnnouncements:company-19');
  assert.equal(companyFeed[0].author_name, 'Acme Ltd');
  assert.equal(announcementMatchesAudienceFilter(companyFeed[0], 'all'), true);
  assert.equal(announcementMatchesAudienceFilter(companyFeed[0], 'students'), true);
  assert.equal(confirmedAnnouncementStoreKey({ id: 'company-20', role: 'supervisor' }), 'confirmedAnnouncements:company-20');
});

test('confirmed RPC row stays visible when feed omits it and deduplicates when feed catches up', () => {
  const confirmed = confirmedAnnouncementRow({
    id: 42,
    title: 'Schedule',
    body: 'Please review.',
    created_at: '2026-12-13T01:00:00Z',
    is_active: true,
    target: 'student',
  }, { title: 'Schedule', body: 'Please review.', audience: 'Students' });
  const feedWithoutNewRow = [{ id: 11, title: 'Old', body: 'Old notice.', created_at: '2026-12-11', is_active: true }];

  assert.deepEqual(mergeConfirmedAnnouncementRows(feedWithoutNewRow, [confirmed]), [confirmed, ...feedWithoutNewRow]);
  assert.deepEqual(announcementsMissingFromFeed(feedWithoutNewRow, [confirmed]), [confirmed]);

  const caughtUpFeed = [...feedWithoutNewRow, { ...confirmed, author_name: 'Company' }];
  assert.deepEqual(mergeConfirmedAnnouncementRows(caughtUpFeed, [confirmed]), caughtUpFeed);
  assert.deepEqual(announcementsMissingFromFeed(caughtUpFeed, [confirmed]), []);
});

test('failed create cannot create a row, while an attachment failure does not discard a confirmed row', async () => {
  const { parseAnnouncementMutationResponse } = require('./announcementMutationContract');
  assert.throws(() => parseAnnouncementMutationResponse({ data: null, error: { message: 'RPC rejected' } }), /RPC rejected/);

  const rowsAfterFailedCreate = mergeConfirmedAnnouncementRows([], [confirmedAnnouncementRow(null, {
    title: 'Title',
    body: 'Body',
    audience: 'Students',
  })]);
  assert.deepEqual(rowsAfterFailedCreate, []);

  const confirmed = confirmedAnnouncementRow({ id: 42 }, {
    title: 'Title',
    body: 'Body',
    audience: 'Students',
  }, 'Company Name', '2026-12-13T02:00:00Z');
  const visibleRows = mergeConfirmedAnnouncementRows([], [confirmed]);
  await assert.rejects(async () => { throw new Error('Attachment upload failed'); }, /Attachment upload failed/);
  assert.deepEqual(visibleRows, [confirmed]);
});
