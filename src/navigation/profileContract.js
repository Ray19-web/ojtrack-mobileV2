const SERVER_ROLES = new Set(['student', 'coordinator', 'company', 'admin']);
const INVALID_PROFILE_MESSAGE = 'Your account is inactive, awaiting setup, or requires recovery.';

function parseAuthenticatedProfile(value) {
  const isRecord = value !== null && typeof value === 'object' && !Array.isArray(value);
  const hasRole = isRecord && Object.prototype.hasOwnProperty.call(value, 'role');

  if (!hasRole || !SERVER_ROLES.has(value.role)) {
    throw new Error(INVALID_PROFILE_MESSAGE);
  }

  return {
    ...value,
    role: value.role === 'company' ? 'supervisor' : value.role,
  };
}

function parseAuthenticatedProfileResponse({ data, error }) {
  if (error) throw new Error(INVALID_PROFILE_MESSAGE);
  return parseAuthenticatedProfile(data);
}

module.exports = {
  INVALID_PROFILE_MESSAGE,
  parseAuthenticatedProfile,
  parseAuthenticatedProfileResponse,
};
