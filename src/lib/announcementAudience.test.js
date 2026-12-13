const assert = require('node:assert/strict');
const test = require('node:test');
const {
  announcementAudienceFilterKey,
  announcementAudienceLabel,
  buildAnnouncementCreatePayload,
  buildAnnouncementUpdatePayload,
  resolveAnnouncementTargetRole,
} = require('./announcementAudience');

test('announcement audience labels map to client RPC target-role values', () => {
  const cases = [
    ['Everyone', 'all'],
    ['Students', 'student'],
    ['My students', 'my students'],
    ['Coordinators', 'coordinator'],
    ['Supervisors', 'company'],
  ];

  for (const [audience, targetRole] of cases) {
    assert.equal(resolveAnnouncementTargetRole(audience), targetRole);
  }
});

test('announcement audience resolver accepts values configured in the client mapping', () => {
  for (const targetRole of ['all', 'student', 'coordinator', 'company', 'my students']) {
    assert.equal(resolveAnnouncementTargetRole(targetRole), targetRole);
  }
});

test('announcement audience resolver rejects unsupported values', () => {
  for (const audience of [null, '', 'Administrators']) {
    assert.throws(() => resolveAnnouncementTargetRole(audience), {
      message: 'Select a valid announcement audience.',
    });
  }
});

test('company Students publish payload uses the canonical student role', () => {
  assert.deepEqual(buildAnnouncementCreatePayload({
    title: 'Training schedule',
    body: 'Please review the new schedule.',
    audience: 'Students',
  }), {
    p_title: 'Training schedule',
    p_body: 'Please review the new schedule.',
    p_tag: 'General',
    p_target_role: 'student',
    p_pinned: false,
    p_expires_at: null,
  });
});

test('coordinator My students publish payload preserves the coordinator audience', () => {
  assert.equal(buildAnnouncementCreatePayload({
    title: 'Coordinator notice',
    body: 'Please submit your entries.',
    audience: 'My students',
  }).p_target_role, 'my students');
});

test('announcement update payload uses the same canonical audience mapping', () => {
  assert.deepEqual(buildAnnouncementUpdatePayload({
    id: 8,
    title: 'Updated',
    body: 'Updated notice.',
    audience: 'Students',
  }), {
    p_post_id: 8,
    p_title: 'Updated',
    p_body: 'Updated notice.',
    p_tag: 'General',
    p_target_role: 'student',
    p_pinned: false,
    p_expires_at: null,
  });
});

test('announcement audience labels normalize canonical targets for display and filtering', () => {
  const cases = [
    ['all', 'Everyone', 'everyone'],
    ['students', 'Students', 'students'],
    ['my students', 'Students', 'students'],
    ['coordinator', 'Coordinators', 'coordinators'],
    ['company', 'Supervisors', 'supervisors'],
  ];

  for (const [target, label, filterKey] of cases) {
    assert.equal(announcementAudienceLabel(target), label);
    assert.equal(announcementAudienceFilterKey(target), filterKey);
  }
});
