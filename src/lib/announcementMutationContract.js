const INVALID_ANNOUNCEMENT_MUTATION_MESSAGE = 'Official announcement could not be saved. Please try again later.';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isId(value) {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

function parseAnnouncementMutationResponse({ data, error }) {
  if (error) throw new Error(error.message);
  if (!isRecord(data) || !isId(data.id)) {
    throw new Error(INVALID_ANNOUNCEMENT_MUTATION_MESSAGE);
  }
  return data;
}

module.exports = {
  INVALID_ANNOUNCEMENT_MUTATION_MESSAGE,
  parseAnnouncementMutationResponse,
};
