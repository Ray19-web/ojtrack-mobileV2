const TARGET_ROLE_BY_AUDIENCE = {
  all: 'all',
  everyone: 'all',
  student: 'student',
  students: 'student',
  'my students': 'my students',
  coordinator: 'coordinator',
  coordinators: 'coordinator',
  company: 'company',
  supervisor: 'company',
  supervisors: 'company',
};

function resolveAnnouncementTargetRole(audience) {
  if (typeof audience !== 'string') {
    throw new Error('Select a valid announcement audience.');
  }

  const value = audience.trim().toLowerCase();
  const targetRole = TARGET_ROLE_BY_AUDIENCE[value];
  if (!targetRole) {
    throw new Error('Select a valid announcement audience.');
  }

  return targetRole;
}

function buildAnnouncementCreatePayload({ title, body, audience }) {
  return {
    p_title: title.trim(),
    p_body: body.trim(),
    p_tag: 'General',
    p_target_role: resolveAnnouncementTargetRole(audience),
    p_pinned: false,
    p_expires_at: null,
  };
}

function buildAnnouncementUpdatePayload({ id, title, body, audience }) {
  return {
    p_post_id: id,
    ...buildAnnouncementCreatePayload({ title, body, audience }),
  };
}

function announcementAudienceFilterKey(audience) {
  if (typeof audience !== 'string') return '';
  const value = audience.trim().toLowerCase();
  if (value === 'all' || value === 'everyone') return 'everyone';
  if (value === 'student' || value === 'students' || value === 'my students') return 'students';
  if (value === 'coordinator' || value === 'coordinators') return 'coordinators';
  if (value === 'company' || value === 'supervisor' || value === 'supervisors') return 'supervisors';
  return value;
}

function announcementAudienceLabel(audience) {
  const key = announcementAudienceFilterKey(audience);
  if (key === 'everyone') return 'Everyone';
  if (key === 'students') return 'Students';
  if (key === 'coordinators') return 'Coordinators';
  if (key === 'supervisors') return 'Supervisors';
  return typeof audience === 'string' ? audience : '';
}

module.exports = {
  announcementAudienceFilterKey,
  announcementAudienceLabel,
  buildAnnouncementCreatePayload,
  buildAnnouncementUpdatePayload,
  resolveAnnouncementTargetRole,
};
