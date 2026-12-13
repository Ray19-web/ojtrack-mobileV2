const INVALID_REQUIREMENTS_WORKSPACE_MESSAGE = 'Official requirements could not be loaded. Please try again later.';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isId(value) {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

function isOptionalString(value) {
  return value == null || typeof value === 'string';
}

function isOptionalId(value) {
  return value == null || isId(value);
}

function isOptionalRecord(value) {
  return value == null || isRecord(value);
}

function isOptionalReportVersion(value) {
  return isOptionalRecord(value)
    && isOptionalString(value?.instructions)
    && isOptionalRecord(value?.template)
    && isOptionalString(value?.template?.title);
}

function isReportSubmission(submission) {
  return isRecord(submission)
    && isId(submission.id)
    && typeof submission.version_no === 'number'
    && Number.isFinite(submission.version_no)
    && typeof submission.status === 'string'
    && isOptionalString(submission.student_note)
    && isOptionalString(submission.review_notes)
    && isOptionalString(submission.submitted_at)
    && isOptionalId(submission.attachment_id);
}

function parseReportAssignments(data, requireAssignmentStatus = false) {
  if (!Array.isArray(data)) {
    throw new Error(INVALID_REQUIREMENTS_WORKSPACE_MESSAGE);
  }

  for (const assignment of data) {
    if (!isRecord(assignment)
      || !isId(assignment.id)
      || (requireAssignmentStatus ? typeof assignment.status !== 'string' : !isOptionalString(assignment.status))
      || !isOptionalString(assignment.due_date)
      || !isOptionalString(assignment.assigned_at)
      || !isOptionalReportVersion(assignment.version)
      || !Array.isArray(assignment.submissions)
      || assignment.submissions.some((submission) => !isReportSubmission(submission))) {
      throw new Error(INVALID_REQUIREMENTS_WORKSPACE_MESSAGE);
    }
  }

  return data;
}

function parseStudentReports(data) {
  return parseReportAssignments(data, true);
}

function parseCoordinatorReportReviews(data) {
  parseReportAssignments(data);

  for (const assignment of data) {
    if ((assignment.enrollment != null && !isRecord(assignment.enrollment))
      || (assignment.enrollment?.students != null && !isRecord(assignment.enrollment.students))
      || !isOptionalString(assignment.enrollment?.students?.student_id_no)
      || (assignment.enrollment?.students?.users != null && !isRecord(assignment.enrollment.students.users))
      || !isOptionalString(assignment.enrollment?.students?.users?.name)) {
      throw new Error(INVALID_REQUIREMENTS_WORKSPACE_MESSAGE);
    }
  }

  return data.map((assignment) => ({
    ...assignment,
    submissions: [...assignment.submissions].sort((a, b) => b.version_no - a.version_no),
  })).filter((assignment) => assignment.submissions[0]?.status === 'submitted');
}

function parseStudentRequirements(data) {
  if (!Array.isArray(data)) {
    throw new Error(INVALID_REQUIREMENTS_WORKSPACE_MESSAGE);
  }

  for (const assignment of data) {
    if (!isRecord(assignment)
      || !isId(assignment.id)
      || typeof assignment.status !== 'string'
      || !isOptionalString(assignment.due_date)
      || !isOptionalString(assignment.assignment_note)
      || (assignment.version != null && !isRecord(assignment.version))
      || (assignment.version?.description != null && typeof assignment.version.description !== 'string')
      || (assignment.version?.instructions != null && typeof assignment.version.instructions !== 'string')
      || (assignment.version?.definition != null && !isRecord(assignment.version.definition))
      || (assignment.version?.definition?.title != null && typeof assignment.version.definition.title !== 'string')
      || !Array.isArray(assignment.submissions)) {
      throw new Error(INVALID_REQUIREMENTS_WORKSPACE_MESSAGE);
    }

    for (const submission of assignment.submissions) {
      if (!isRecord(submission)
        || !isId(submission.id)
        || typeof submission.version_no !== 'number'
        || !Number.isFinite(submission.version_no)
        || typeof submission.status !== 'string'
        || !isOptionalString(submission.review_notes)
        || !isOptionalId(submission.attachment_id)) {
        throw new Error(INVALID_REQUIREMENTS_WORKSPACE_MESSAGE);
      }
    }
  }

  return data;
}

function parseCoordinatorRequirementReviews(data) {
  if (!Array.isArray(data)) {
    throw new Error(INVALID_REQUIREMENTS_WORKSPACE_MESSAGE);
  }

  for (const assignment of data) {
    if (!isRecord(assignment)
      || !isId(assignment.id)
      || (assignment.version != null && !isRecord(assignment.version))
      || (assignment.version?.definition != null && !isRecord(assignment.version.definition))
      || !isOptionalString(assignment.version?.definition?.title)
      || (assignment.enrollment != null && !isRecord(assignment.enrollment))
      || (assignment.enrollment?.students != null && !isRecord(assignment.enrollment.students))
      || !isOptionalString(assignment.enrollment?.students?.student_id_no)
      || (assignment.enrollment?.students?.users != null && !isRecord(assignment.enrollment.students.users))
      || !isOptionalString(assignment.enrollment?.students?.users?.name)
      || !Array.isArray(assignment.submissions)) {
      throw new Error(INVALID_REQUIREMENTS_WORKSPACE_MESSAGE);
    }

    for (const submission of assignment.submissions) {
      if (!isRecord(submission)
        || !isId(submission.id)
        || typeof submission.version_no !== 'number'
        || !Number.isFinite(submission.version_no)
        || typeof submission.status !== 'string'
        || !isOptionalString(submission.submitted_at)
        || !isOptionalString(submission.review_notes)
        || !isOptionalId(submission.attachment_id)
        || (submission.attachment != null && !isRecord(submission.attachment))
        || !isOptionalString(submission.attachment?.original_filename)) {
        throw new Error(INVALID_REQUIREMENTS_WORKSPACE_MESSAGE);
      }
    }
  }

  return data.map((assignment) => ({
    ...assignment,
    submissions: [...assignment.submissions].sort((a, b) => b.version_no - a.version_no),
  })).filter((assignment) => assignment.submissions[0]?.status === 'submitted' && assignment.submissions[0]?.attachment_id);
}

module.exports = {
  INVALID_REQUIREMENTS_WORKSPACE_MESSAGE,
  parseCoordinatorReportReviews,
  parseCoordinatorRequirementReviews,
  parseStudentReports,
  parseStudentRequirements,
};
