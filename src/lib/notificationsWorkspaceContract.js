const INVALID_NOTIFICATIONS_WORKSPACE_MESSAGE = 'Official notifications could not be loaded. Please try again later.';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isFiniteId(value) {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

function parseNotificationsWorkspace(value) {
  if (!isRecord(value) || !Array.isArray(value.items)) {
    throw new Error(INVALID_NOTIFICATIONS_WORKSPACE_MESSAGE);
  }

  for (const item of value.items) {
    if (!isRecord(item)
      || (item.id != null && !isFiniteId(item.id))
      || (item.notif_type != null && typeof item.notif_type !== 'string')
      || (item.message != null && typeof item.message !== 'string')
      || (item.created_at != null && typeof item.created_at !== 'string')
      || (item.is_read != null && typeof item.is_read !== 'boolean'
        && (typeof item.is_read !== 'number' || !Number.isFinite(item.is_read)))
      || (item.link != null && typeof item.link !== 'string')) {
      throw new Error(INVALID_NOTIFICATIONS_WORKSPACE_MESSAGE);
    }
  }

  return value;
}

function parseNotificationsWorkspaceResponse({ data, error }) {
  if (error) throw new Error(error.message);
  return parseNotificationsWorkspace(data);
}

module.exports = {
  INVALID_NOTIFICATIONS_WORKSPACE_MESSAGE,
  parseNotificationsWorkspace,
  parseNotificationsWorkspaceResponse,
};
