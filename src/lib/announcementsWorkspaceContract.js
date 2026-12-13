const INVALID_ANNOUNCEMENTS_WORKSPACE_MESSAGE = 'Official announcements could not be loaded. Please try again later.';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isId(value) {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

function parseAnnouncementsWorkspace(value) {
  if (!isRecord(value) || !Array.isArray(value.feed)) {
    throw new Error(INVALID_ANNOUNCEMENTS_WORKSPACE_MESSAGE);
  }

  for (const item of value.feed) {
    if (!isRecord(item)
      || !isId(item.id)
      || typeof item.title !== 'string'
      || typeof item.body !== 'string'
      || typeof item.created_at !== 'string'
      || (item.author_name != null && typeof item.author_name !== 'string')
      || (item.target != null && typeof item.target !== 'string')
      || (typeof item.is_active !== 'boolean'
        && (typeof item.is_active !== 'number' || !Number.isFinite(item.is_active)))) {
      throw new Error(INVALID_ANNOUNCEMENTS_WORKSPACE_MESSAGE);
    }
  }

  return value;
}

function parseAnnouncementsWorkspaceResponse({ data, error }) {
  if (error) throw new Error(error.message);
  return parseAnnouncementsWorkspace(data);
}

module.exports = {
  INVALID_ANNOUNCEMENTS_WORKSPACE_MESSAGE,
  parseAnnouncementsWorkspace,
  parseAnnouncementsWorkspaceResponse,
};
