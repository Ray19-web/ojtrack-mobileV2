const INVALID_ATTENDANCE_WORKSPACE_MESSAGE = 'Official attendance could not be loaded. Please try again later.';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNumericScalar(value) {
  if (typeof value === 'number') return Number.isFinite(value);
  return typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value));
}

function isStudentId(value) {
  const id = Number(value);
  return (typeof value === 'number' || typeof value === 'string')
    && Number.isInteger(id)
    && id > 0;
}

function validateRecord(row, { strings = [], numbers = [], presence = [], studentId = false } = {}) {
  if (!isRecord(row)) return false;
  for (const field of strings) {
    if (row[field] != null && typeof row[field] !== 'string') return false;
  }
  for (const field of numbers) {
    if (row[field] != null && !isNumericScalar(row[field])) return false;
  }
  for (const field of presence) {
    if (row[field] != null && typeof row[field] !== 'string' && typeof row[field] !== 'boolean') return false;
  }
  return !studentId || row.student_id == null || isStudentId(row.student_id);
}

function parseAttendanceWorkspace(value) {
  if (!isRecord(value)
    || !Array.isArray(value.records)
    || value.records.some((row) => !validateRecord(row, {
      strings: ['date', 'time_in', 'time_out'],
      numbers: ['hours_rendered', 'credited_minutes'],
      presence: ['morning_in', 'morning_out', 'afternoon_in', 'afternoon_out'],
      studentId: true,
    }))
    || (value.trainees != null && (!Array.isArray(value.trainees) || value.trainees.some((row) => !validateRecord(row, {
      strings: ['name', 'student_id_no', 'ojt_status'],
      numbers: ['rendered_hours'],
      studentId: true,
    }))))
    || (value.summary != null && !validateRecord(value.summary, {
      numbers: ['period_hours', 'rendered_hours', 'required_hours'],
    }))
    || (value.date != null && typeof value.date !== 'string')) {
    throw new Error(INVALID_ATTENDANCE_WORKSPACE_MESSAGE);
  }

  return value;
}

function parseAttendanceWorkspaceResponse({ data, error }) {
  if (error) throw new Error(error.message);
  return parseAttendanceWorkspace(data);
}

module.exports = {
  INVALID_ATTENDANCE_WORKSPACE_MESSAGE,
  parseAttendanceWorkspace,
  parseAttendanceWorkspaceResponse,
};
