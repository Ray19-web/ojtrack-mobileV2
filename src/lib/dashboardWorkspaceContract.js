const INVALID_DASHBOARD_WORKSPACE_MESSAGE = 'Official dashboard data could not be loaded. Please try again later.';
const DASHBOARD_ROLES = new Set(['student', 'company', 'coordinator', 'admin']);

const ROLE_FIELDS = {
  student: {
    numbers: ['rendered_hours', 'required_hours', 'progress_pct', 'remaining_hours'],
  },
  company: {
    strings: ['company_name'],
    arrays: {
      trainees_progress: {
        strings: ['name', 'ojt_status'],
        ids: ['id', 'student_id'],
        numbers: ['rendered_hours', 'rendered', 'required_hours', 'required', 'progress_pct'],
      },
    },
    records: {
      stats: { numbers: ['eligible_certificates', 'pending_evaluations', 'assigned_trainees'] },
    },
  },
  coordinator: {
    strings: ['term_name'],
    arrays: {
      student_hours: {
        strings: ['name'],
        ids: ['id', 'student_id'],
        numbers: ['rendered_hours', 'required_hours', 'rendered', 'required', 'progress_pct'],
      },
    },
    records: {
      stats: { numbers: ['placed_students', 'assigned_students', 'pending_requirements', 'pending_reports', 'pending_journals'] },
    },
  },
  admin: {
    arrays: {
      recent_activity: {
        strings: ['details', 'action', 'actor', 'created_at'],
        ids: ['id'],
      },
    },
    records: {
      admin_analytics: { records: { ojt_status_bars: { numbers: ['total_enrollments', 'total_students', 'ongoing'] } } },
      ojt_status_bars: { numbers: ['total_enrollments', 'total_students', 'ongoing'] },
      stats: { numbers: ['students', 'placed_students', 'active_accounts', 'active_companies', 'active_coordinators', 'active_programs'] },
    },
  },
};

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNumericScalar(value) {
  if (typeof value === 'number') return Number.isFinite(value);
  return typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value));
}

function isId(value) {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

function validateFields(value, schema) {
  if (!isRecord(value)) return false;
  for (const field of schema.strings || []) {
    if (value[field] != null && typeof value[field] !== 'string') return false;
  }
  for (const field of schema.ids || []) {
    if (value[field] != null && !isId(value[field])) return false;
  }
  for (const field of schema.numbers || []) {
    if (value[field] != null && !isNumericScalar(value[field])) return false;
  }
  for (const [field, itemSchema] of Object.entries(schema.records || {})) {
    if (value[field] != null && !validateFields(value[field], itemSchema)) return false;
  }
  for (const [field, itemSchema] of Object.entries(schema.arrays || {})) {
    if (value[field] != null && (!Array.isArray(value[field]) || value[field].some((item) => !validateFields(item, itemSchema)))) return false;
  }
  return true;
}

function parseDashboardWorkspace(value) {
  if (!isRecord(value) || !Object.prototype.hasOwnProperty.call(value, 'role') || !DASHBOARD_ROLES.has(value.role)) {
    throw new Error(INVALID_DASHBOARD_WORKSPACE_MESSAGE);
  }
  if (!validateFields(value, ROLE_FIELDS[value.role])) {
    throw new Error(INVALID_DASHBOARD_WORKSPACE_MESSAGE);
  }
  return value;
}

function parseDashboardWorkspaceResponse({ data, error }) {
  if (error) throw new Error(error.message);
  return parseDashboardWorkspace(data);
}

module.exports = {
  INVALID_DASHBOARD_WORKSPACE_MESSAGE,
  parseDashboardWorkspace,
  parseDashboardWorkspaceResponse,
};
