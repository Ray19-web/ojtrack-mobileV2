import { supabase } from './supabase';
const {
  parseCoordinatorReportReviews,
  parseCoordinatorRequirementReviews,
  parseStudentReports,
  parseStudentRequirements,
} = require('./requirementsWorkspaceContract');
const { parseFileDownloadResponse } = require('./fileDownloadContract');
const { parseRequirementReviewResponse } = require('./requirementMutationContract');

const maxBytes = 10 * 1024 * 1024;
const allowedName = /\.(pdf|jpe?g|png|docx?)$/i;

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  return supabase;
}

export function validateRequirementFile({ name, size }) {
  if (!name || !allowedName.test(name)) {
    throw new Error('Choose a PDF, JPG, PNG, DOC, or DOCX file.');
  }
  if (!Number.isFinite(size) || size <= 0 || size > maxBytes) {
    throw new Error(`${name} must be between 1 byte and 10 MB.`);
  }
}

export async function fetchStudentRequirements() {
  const client = requireClient();
  const { data, error } = await client
    .from('requirement_assignments')
    .select('id,status,due_date,assignment_note,version:requirement_definition_versions(description,instructions,definition:requirement_definitions(title)),submissions:requirement_submissions(id,version_no,status,submitted_at,review_notes,attachment_id)')
    .order('due_date', { ascending: true, nullsFirst: false });
  if (error) throw new Error(error.message);
  return parseStudentRequirements(data);
}

export async function fetchStudentReports() {
  const client = requireClient();
  const { data, error } = await client
    .from('report_assignments')
    .select('id,status,due_date,assigned_at,version:report_template_versions(report_type,instructions,template:report_templates(title)),submissions:report_submissions(id,version_no,status,student_note,review_notes,submitted_at,attachment_id)')
    .order('due_date', { ascending: true, nullsFirst: false });
  if (error) throw new Error(error.message);
  return parseStudentReports(data);
}

export async function fetchCoordinatorRequirementReviews() {
  const client = requireClient();
  const { data, error } = await client
    .from('requirement_assignments')
    .select('id,status,due_date,assignment_note,version:requirement_definition_versions(description,instructions,definition:requirement_definitions(title)),enrollment:ojt_enrollments(students(student_id_no,users(name))),submissions:requirement_submissions(id,version_no,status,submitted_at,review_notes,attachment_id,attachment:attachments(original_filename))')
    .eq('status', 'assigned')
    .order('due_date', { ascending: true, nullsFirst: false });
  if (error) throw new Error(error.message);
  return parseCoordinatorRequirementReviews(data);
}

export async function fetchCoordinatorReportReviews() {
  const client = requireClient();
  const { data, error } = await client
    .from('report_assignments')
    .select('id,due_date,version:report_template_versions(instructions,template:report_templates(title)),enrollment:ojt_enrollments(students(student_id_no,users(name))),submissions:report_submissions(id,version_no,status,submitted_at,student_note,review_notes,attachment_id)')
    .order('due_date', { ascending: true, nullsFirst: false });
  if (error) throw new Error(error.message);
  return parseCoordinatorReportReviews(data);
}

export async function reviewRequirement(submissionId, decision, notes) {
  const client = requireClient();
  const { data, error } = await client.rpc('mobile_review_requirement', {
    p_submission_id: submissionId,
    p_decision: decision,
    p_notes: notes.trim(),
  });
  return parseRequirementReviewResponse({ data, error });
}

export async function reviewReport(submissionId, decision, notes) {
  const client = requireClient();
  const { data, error } = await client.rpc('mobile_review_report', { p_submission_id: submissionId, p_decision: decision, p_remarks: notes.trim() });
  if (error) throw new Error(error.message);
  return data || {};
}

async function requirementAction(name, args) {
  const client = requireClient();
  const { data, error } = await client.rpc(name, args);
  if (error) throw new Error(error.message);
  return data || {};
}

export async function fetchRequirementAuthoring() {
  const client = requireClient();
  const { data, error } = await client.rpc('mobile_requirement_authoring');
  if (error) throw new Error(error.message);
  return { templates: data?.templates || [], students: data?.students || [] };
}

export const addRequirementTemplates = (names, description) => requirementAction('mobile_add_requirement_templates', {
  p_names: names,
  p_description: description.trim(),
});

export const editRequirementTemplate = (template, name, description) => requirementAction('mobile_edit_requirement_template', {
  p_definition_id: template.id,
  p_expected_version_id: template.version_id,
  p_name: name.trim(),
  p_description: description.trim(),
});

export const archiveRequirementTemplate = (definitionId) => requirementAction('mobile_archive_requirement_template', {
  p_definition_id: definitionId,
});

export async function fetchArchivedRequirementTemplates() {
  const client = requireClient();
  const { data, error } = await client.rpc('mobile_archived_requirement_templates');
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? data : [];
}

export const restoreRequirementTemplate = (definitionId) => requirementAction('mobile_restore_requirement_template', {
  p_definition_id: definitionId,
});

export const assignRequirements = (definitionIds, studentIds, deadline) => requirementAction('mobile_assign_requirements', {
  p_definition_ids: definitionIds,
  p_student_ids: studentIds,
  p_deadline: deadline || null,
});

async function documentEndpoint(action, body, headers = {}) {
  const client = requireClient();
  const { data: { session } } = await client.auth.getSession();
  if (!session) throw new Error('Your session has expired. Please sign in again.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);
  try {
    const response = await fetch(
      `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/requirement-documents?action=${action}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          apikey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
          ...headers,
        },
        body,
        signal: controller.signal,
      },
    );
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Document action failed. Please retry.');
    return action === 'download' ? parseFileDownloadResponse(result) : result;
  } finally {
    clearTimeout(timer);
  }
}

export async function uploadRequirement(assignmentId, requestId, name, bytes) {
  validateRequirementFile({ name, size: bytes.byteLength });
  return documentEndpoint('upload', bytes, {
    'Content-Type': 'application/octet-stream',
    'x-assignment-id': String(assignmentId),
    'x-request-id': requestId,
    'x-filename': encodeURIComponent(name),
  });
}

export async function requirementDownload(submissionId) {
  return documentEndpoint('download', JSON.stringify({ submission_id: submissionId }), {
    'Content-Type': 'application/json',
  });
}

export const fetchCoordinatorReportsOverview = async () => {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc('mobile_coord_reports_overview');
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? data : [];
};
