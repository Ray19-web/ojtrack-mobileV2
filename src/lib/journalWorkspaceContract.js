const INVALID_JOURNAL_WORKSPACE_MESSAGE = 'Official journal entries could not be loaded. Please try again later.';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isId(value) {
  return (typeof value === 'string' && value.length > 0)
    || (typeof value === 'number' && Number.isFinite(value));
}

function isOptionalString(value) {
  return value == null || typeof value === 'string';
}

function isOptionalNumericScalar(value) {
  if (value == null) return true;
  if (typeof value === 'number') return Number.isFinite(value);
  return typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value));
}

function isNumericScalar(value) {
  return value != null && isOptionalNumericScalar(value);
}

function isJournalRevision(revision) {
  return isRecord(revision)
    && isNumericScalar(revision.revision_no)
    && typeof revision.status === 'string'
    && isOptionalString(revision.review_notes);
}

function parseJournalWorkspace(data) {
  if (!isRecord(data)
    || !Array.isArray(data.entries)
    || (data.summary != null && (!isRecord(data.summary) || !isOptionalNumericScalar(data.summary.pending)))) {
    throw new Error(INVALID_JOURNAL_WORKSPACE_MESSAGE);
  }

  for (const entry of data.entries) {
    if (!isRecord(entry)
      || !isId(entry.id)
      || typeof entry.entry_date !== 'string'
      || typeof entry.activities !== 'string'
      || typeof entry.status !== 'string'
      || !isOptionalNumericScalar(entry.claimed_minutes)
      || !isOptionalString(entry.learnings)
      || !isOptionalString(entry.challenges)
      || !isOptionalString(entry.review_notes)
      || !isOptionalString(entry.submitted_at)
      || !isOptionalString(entry.student_name)
      || !isOptionalString(entry.student_id_no)
      || (entry.revision_id != null && !isId(entry.revision_id))
      || (entry.status === 'submitted' && !isId(entry.revision_id))
      || (entry.revisions != null && (!Array.isArray(entry.revisions) || entry.revisions.some((revision) => !isJournalRevision(revision))))) {
      throw new Error(INVALID_JOURNAL_WORKSPACE_MESSAGE);
    }
  }

  return data;
}

function parseJournalWorkspaceResponse({ data, error }) {
  if (error) throw new Error(error.message);
  return parseJournalWorkspace(data);
}

module.exports = {
  INVALID_JOURNAL_WORKSPACE_MESSAGE,
  parseJournalWorkspace,
  parseJournalWorkspaceResponse,
};
