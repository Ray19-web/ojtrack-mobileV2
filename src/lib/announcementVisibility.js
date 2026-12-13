const {
  announcementAudienceFilterKey,
  resolveAnnouncementTargetRole,
} = require('./announcementAudience');

function announcementFeedContainsId(feed, id) {
  if (!Array.isArray(feed) || id === null || id === undefined) return false;
  return feed.some((item) => item?.id !== null && item?.id !== undefined && String(item.id) === String(id));
}

function isUsableAnnouncementId(id) {
  return (typeof id === 'string' && id.trim().length > 0)
    || (typeof id === 'number' && Number.isFinite(id));
}

function confirmedAnnouncementRow(result, submitted, authorName = null, createdAt = new Date().toISOString()) {
  if (!result || typeof result !== 'object' || Array.isArray(result)
    || !isUsableAnnouncementId(result.id)) {
    return null;
  }

  let target;
  try {
    target = resolveAnnouncementTargetRole(submitted?.audience);
  } catch {
    return null;
  }
  const submittedTitle = typeof submitted?.title === 'string' ? submitted.title.trim() : null;
  const submittedBody = typeof submitted?.body === 'string' ? submitted.body.trim() : null;
  const title = typeof result.title === 'string' ? result.title : submittedTitle;
  const body = typeof result.body === 'string' ? result.body : submittedBody;
  if (typeof title !== 'string' || typeof body !== 'string') return null;

  return {
    id: result.id,
    title,
    body,
    created_at: typeof result.created_at === 'string' ? result.created_at : createdAt,
    is_active: typeof result.is_active === 'boolean' || (typeof result.is_active === 'number' && Number.isFinite(result.is_active))
      ? result.is_active
      : true,
    target: typeof result.target === 'string' && result.target.trim() ? result.target : target,
    ...(typeof result.author_name === 'string'
      ? { author_name: result.author_name }
      : typeof authorName === 'string' && authorName.trim() ? { author_name: authorName } : {}),
  };
}

function announcementMatchesAudienceFilter(announcement, filterKey) {
  if (filterKey === 'all') return true;
  return announcementAudienceFilterKey(announcement?.target) === filterKey;
}

function confirmedAnnouncementStoreKey(session) {
  const identity = typeof session?.id === 'string' && session.id
    ? session.id
    : typeof session?.email === 'string' && session.email
      ? session.email
      : session?.role || 'anonymous';
  return `confirmedAnnouncements:${identity}`;
}

function mergeConfirmedAnnouncementRows(feed, confirmedRows) {
  const rows = Array.isArray(feed) ? [...feed] : [];
  const presentIds = new Set(rows
    .filter((item) => item?.id !== null && item?.id !== undefined)
    .map((item) => String(item.id)));

  for (const item of confirmedRows || []) {
    if (!item || item.id === null || item.id === undefined) continue;
    const id = String(item.id);
    if (!presentIds.has(id)) {
      rows.unshift(item);
      presentIds.add(id);
    }
  }
  return rows;
}

function announcementsMissingFromFeed(feed, confirmedRows) {
  const rows = confirmedRows || [];
  const missing = rows.filter((item) => !announcementFeedContainsId(feed, item?.id));
  return missing.length === rows.length ? rows : missing;
}

module.exports = {
  announcementFeedContainsId,
  announcementsMissingFromFeed,
  announcementMatchesAudienceFilter,
  confirmedAnnouncementStoreKey,
  confirmedAnnouncementRow,
  isUsableAnnouncementId,
  mergeConfirmedAnnouncementRows,
};
