const PROFILE_TEXT_FIELDS = [
  'contact_number',
  'login_email',
  'student_id_no',
  'program_code',
  'program_name',
  'year_level',
  'coordinator_name',
  'company_name',
  'coordinator_id_no',
  'department',
];
const PROFILE_DISPLAY_SCALARS = ['required_hours', 'trainee_count'];
const INVALID_PROFILE_WORKSPACE_MESSAGE = 'Official profile details could not be loaded. Please try again later.';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseProfileWorkspace(value) {
  if (!isRecord(value)) {
    throw new Error(INVALID_PROFILE_WORKSPACE_MESSAGE);
  }

  for (const field of PROFILE_TEXT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(value, field)
      && value[field] !== null
      && typeof value[field] !== 'string') {
      throw new Error(INVALID_PROFILE_WORKSPACE_MESSAGE);
    }
  }

  for (const field of PROFILE_DISPLAY_SCALARS) {
    if (Object.prototype.hasOwnProperty.call(value, field)
      && value[field] !== null
      && typeof value[field] !== 'string'
      && (typeof value[field] !== 'number' || !Number.isFinite(value[field]))) {
      throw new Error(INVALID_PROFILE_WORKSPACE_MESSAGE);
    }
  }

  return value;
}

function parseProfileWorkspaceResponse({ data, error }) {
  if (error) throw new Error(INVALID_PROFILE_WORKSPACE_MESSAGE);
  return parseProfileWorkspace(data);
}

module.exports = {
  INVALID_PROFILE_WORKSPACE_MESSAGE,
  parseProfileWorkspace,
  parseProfileWorkspaceResponse,
};
