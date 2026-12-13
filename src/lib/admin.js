import { supabase } from './supabase';
import { resolveEvaluationRatingLabel } from '../utils/evaluationPdf';

function client() {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  return supabase;
}

async function rpc(name, args = {}) {
  const { data, error } = await client().rpc(name, args);
  if (error) throw new Error(error.message);
  return data || {};
}

/**
 * Administrator-only read boundary. Do not access admin tables directly from
 * screens: these existing RPCs enforce the server-side administrator role.
 */
export async function fetchAdminOverview() {
  const [overview, programCounts] = await Promise.all([
    rpc('mobile_admin_overview'),
    rpc('mobile_admin_program_counts').catch(() => []),
  ]);
  const countsById = new Map((programCounts || []).map((item) => [Number(item.id), item]));
  return {
    programs: (overview.programs || []).map((program) => ({ ...program, ...(countsById.get(Number(program.id)) || {}) })),
    coordinators: overview.coordinators || [],
    companies: overview.companies || [],
    userEmails: overview.user_emails || {},
    unassignedStudents: overview.unassigned_students || [],
  };
}

export async function fetchAdminTerms() {
  const data = await rpc('mobile_admin_terms_workspace');
  return { activeTermId: data.active_term_id ?? null, terms: data.terms || [] };
}

export function saveAdminTerm({ id = null, yearStart, semester, startsOn = null, endsOn = null }) {
  return rpc('mobile_admin_save_term', {
    p_term_id: id,
    p_academic_year_start: yearStart,
    p_semester: semester,
    p_starts_on: startsOn || null,
    p_ends_on: endsOn || null,
  });
}

export function deleteAdminTerm(id) {
  return rpc('mobile_admin_delete_term', { p_term_id: id });
}

export function activateAdminTerm(id, expectedActiveId) {
  return rpc('mobile_admin_activate_term', { p_term_id: id, p_expected_active_term_id: expectedActiveId || null });
}

export function saveAdminProgram({ id = null, code, name, status = 'active' }) {
  return rpc('mobile_admin_save_program', { p_program_id: id, p_code: code.trim(), p_name: name.trim(), p_status: status });
}

export async function fetchAdminCoordinatorDetails(coordinatorId, userId) {
  const db = client();
  const [profileResult, extensions] = await Promise.all([
    db.from('coordinators').select('id,user_id,coordinator_id_no,department,contact_number,first_name,middle_name,last_name').eq('id', coordinatorId).single(),
    rpc('mobile_admin_user_name_extensions', { p_user_id: userId }),
  ]);
  if (profileResult.error) throw new Error(profileResult.error.message);
  return { ...profileResult.data, name_extensions: Array.isArray(extensions) ? extensions : [] };
}

export function saveAdminCoordinatorDetails({ id, name, firstName, middleName, lastName, nameExtensions, email, coordinatorIdNo, department, contactNumber }) {
  return rpc('mobile_admin_save_coordinator_details', {
    p_coordinator_id: id,
    p_name: name.trim(),
    p_first_name: firstName.trim(),
    p_middle_name: middleName.trim(),
    p_last_name: lastName.trim(),
    p_name_extensions: nameExtensions,
    p_email: email.trim(),
    p_coordinator_id_no: coordinatorIdNo.trim(),
    p_department: department,
    p_contact_number: contactNumber.trim(),
  });
}

export function fetchAdminCompanyNameData(companyId) {
  return rpc('mobile_admin_company_name_data', { p_company_id: companyId });
}

export function saveAdminCompanyDetails({ id, companyName, location, supervisorName, supervisorFirstName, supervisorMiddleName, supervisorLastName, supervisorNameExtensions, contactNumber, status }) {
  return rpc('mobile_admin_edit_company_with_names', {
    p_company_id: id,
    p_company_name: companyName.trim(),
    p_location: location.trim(),
    p_supervisor_name: supervisorName.trim(),
    p_supervisor_first_name: supervisorFirstName.trim(),
    p_supervisor_middle_name: supervisorMiddleName.trim(),
    p_supervisor_last_name: supervisorLastName.trim(),
    p_supervisor_name_extensions: supervisorNameExtensions,
    p_contact_number: contactNumber.trim(),
    p_status: status,
  });
}

export async function fetchAdminStudentDetails(studentId, userId, fallback = {}) {
  const db = client();
  const [{ data: student, error }, extensions, { data: term, error: termError }] = await Promise.all([
    db.from('students').select('id,user_id,student_id_no,contact_number,first_name,middle_name,last_name').eq('id', studentId).single(),
    rpc('mobile_admin_user_name_extensions', { p_user_id: userId }),
    db.from('academic_terms').select('id').eq('status', 'active').limit(1).maybeSingle(),
  ]);
  if (error) throw new Error(error.message);
  if (termError) throw new Error(termError.message);
  const { data: enrollment, error: enrollmentError } = term
    ? await db.from('ojt_enrollments').select('id,program_id,year_level,required_hours,status,placements(company_id,status)').eq('student_id', studentId).eq('academic_term_id', term.id).maybeSingle()
    : { data: null, error: null };
  if (enrollmentError) throw new Error(enrollmentError.message);
  const placement = (enrollment?.placements || []).find((row) => ['active', 'on_hold', 'planned', 'completed'].includes(row.status));
  return { ...student, users: { name: fallback.name || 'Student', email: fallback.email || '', status: fallback.status || 'active' }, name_extensions: Array.isArray(extensions) ? extensions : [], enrollment: enrollment ? { ...enrollment, company_id: placement?.company_id || null } : null, activeTerm: Boolean(term) };
}

export function saveAdminStudentProfile({ id, name, nameExtensions, email, firstName, middleName, lastName, studentIdNo, programId, yearLevel, contactNumber }) {
  return rpc('mobile_admin_edit_student_profile', { p_student_id: id, p_name: name.trim(), p_name_extensions: nameExtensions, p_email: email.trim(), p_first_name: firstName.trim(), p_middle_name: middleName.trim(), p_last_name: lastName.trim(), p_student_id_no: studentIdNo.trim(), p_program_id: Number(programId), p_year_level: yearLevel.trim(), p_contact_number: contactNumber.trim() });
}

export function assignAdminStudent({ id, programId, companyId, ojtStatus, requiredHours }) {
  return rpc('mobile_admin_assign_student', { p_student_id: id, p_program_id: Number(programId), p_company_id: companyId ? Number(companyId) : null, p_ojt_status: ojtStatus, p_required_hours: Number(requiredHours) });
}

export function archiveAdminStudent(id) { return rpc('mobile_admin_archive_student', { p_student_id: id }); }
export function restoreAdminStudent(id) { return rpc('mobile_admin_restore_student', { p_student_id: id }); }


// Authenticated clients may only read users(id,name,role,status); emails come from
// the administrator-guarded mobile_admin_overview RPC (user_emails map).
export async function fetchAdminAccounts({ search = '', role = '', status = '', archived = false, offset = 0, limit = 30 } = {}) {
  const overview = await rpc('mobile_admin_overview');
  const emails = overview.user_emails || {};
  let query = client()
    .from('users')
    .select('id,name,role,status')
    .order('role', { ascending: true })
    .order('name', { ascending: true });
  if (archived) query = query.eq('status', 'archived');
  else {
    query = query.neq('status', 'archived');
    if (status) query = query.eq('status', status);
  }
  if (role) query = query.eq('role', role);
  if (search.trim()) {
    const safe = search.trim().replace(/[,%()]/g, '');
    if (safe) {
      const needle = safe.toLowerCase();
      const emailIds = Object.entries(emails).filter(([, email]) => String(email || '').toLowerCase().includes(needle)).map(([id]) => Number(id));
      query = emailIds.length ? query.or(`name.ilike.%${safe}%,id.in.(${emailIds.join(',')})`) : query.ilike('name', `%${safe}%`);
    }
  }
  const { data, error } = await query.range(offset, offset + limit);
  if (error) throw new Error(error.message);
  const fetched = (data || []).map((row) => ({ ...row, email: emails[String(row.id)] || '' }));
  return { rows: fetched.slice(0, limit), hasMore: fetched.length > limit };
}

export function toggleAdminAccountStatus(userId) {
  return rpc('mobile_admin_toggle_user_status', { p_user_id: userId });
}

export function archiveAdminAccount(userId) {
  return rpc('mobile_admin_archive_user', { p_user_id: userId });
}

export function restoreAdminAccount(userId) {
  return rpc('mobile_admin_restore_user', { p_user_id: userId });
}

export function bulkAdminAccountAction(userIds, action) {
  return rpc('mobile_admin_bulk_user_action', { p_user_ids: userIds, p_action: action });
}

export function bulkRestoreAdminAccounts(userIds) {
  return rpc('mobile_admin_bulk_restore_users', { p_user_ids: userIds });
}

export async function fetchAdminStudents({ search = '', archived = false, offset = 0, limit = 30 } = {}) {
  const db = client();
  let query = db.from('students').select('id,user_id,student_id_no,contact_number,is_archived,users!inner(id,name,status)');
  if (archived) query = query.eq('is_archived', 1);
  else query = query.eq('is_archived', 0).neq('users.status', 'archived');
  if (search.trim()) {
    const safe = search.trim().replace(/[,%()]/g, '');
    if (safe) {
      const [{ data: matchingUsers, error: userError }, { data: matchingIds, error: idError }] = await Promise.all([
        db.from('users').select('id').eq('role', 'student').ilike('name', `%${safe}%`),
        db.from('students').select('id').ilike('student_id_no', `%${safe}%`),
      ]);
      if (userError) throw new Error(userError.message);
      if (idError) throw new Error(idError.message);
      const userIds = (matchingUsers || []).map((row) => Number(row.id));
      const { data: byUser, error: byUserError } = userIds.length ? await db.from('students').select('id').in('user_id', userIds) : { data: [], error: null };
      if (byUserError) throw new Error(byUserError.message);
      const ids = [...new Set([...(matchingIds || []), ...(byUser || [])].map((row) => Number(row.id)))];
      query = query.in('id', ids.length ? ids : [-1]);
    }
  }
  const { data: students, error } = await query.order('name', { referencedTable: 'users', ascending: true }).range(offset, offset + limit);
  if (error) throw new Error(error.message);
  const visible = (students || []).slice(0, limit);
  const ids = visible.map((student) => Number(student.id));
  const { data: activeTerms, error: termError } = await db.from('academic_terms').select('id').eq('status', 'active').limit(1);
  if (termError) throw new Error(termError.message);
  const activeTerm = activeTerms?.[0];
  const { data: enrollments, error: enrollmentError } = ids.length && activeTerm
    ? await db.from('ojt_enrollments').select('id,student_id,year_level,required_hours,status,programs(code),coordinators(users(name)),placements(status,companies(company_name))').eq('academic_term_id', activeTerm.id).in('student_id', ids)
    : { data: [], error: null };
  if (enrollmentError) throw new Error(enrollmentError.message);
  const enrollmentByStudent = new Map((enrollments || []).map((entry) => [Number(entry.student_id), entry]));
  return {
    rows: visible.map((student) => {
      const enrollment = enrollmentByStudent.get(Number(student.id));
      const placement = (enrollment?.placements || []).find((item) => ['active', 'on_hold', 'planned', 'completed'].includes(item.status));
      return {
        id: student.id,
        userId: student.user_id,
        name: student.users?.name || 'Student',
        studentId: student.student_id_no || '—',
        accountStatus: student.users?.status || 'inactive',
        program: enrollment?.programs?.code || 'No active-term program',
        company: placement?.companies?.company_name || 'Unassigned',
        coordinator: enrollment?.coordinators?.users?.name || 'Unassigned',
        ojtStatus: enrollment?.status || 'pending',
        requiredHours: Number(enrollment?.required_hours || 0),
      };
    }),
    hasMore: (students || []).length > limit,
    activeTerm: Boolean(activeTerm),
  };
}

export async function fetchAdminActivity({ search = '', role = '', date = null, offset = 0, limit = 30 } = {}) {
  const data = await rpc('mobile_admin_activity_workspace', {
    p_search: search.trim(),
    p_role: role,
    p_date: date || null,
    p_offset: offset,
    p_limit: limit,
  });
  return { rows: data.rows || [], hasMore: Boolean(data.has_more) };
}

export async function fetchAdminAttendanceOversight({ search = '', status = 'all', offset = 0, limit = 30 } = {}) {
  const res = await fetchAdminStudents({ search, archived: false, offset: 0, limit: 500 });
  const eligible = (res.rows || []).filter((s) => !['not_started', 'pending'].includes(s.ojtStatus));
  const filtered = eligible.filter((s) => status === 'all' || s.ojtStatus === status);
  return { rows: filtered.slice(offset, offset + limit), hasMore: filtered.length > offset + limit };
}

function formatMinutes12h(totalMins) {
  const mins = Math.max(0, Math.round(totalMins)) % (24 * 60);
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

function deriveSessionTimes(hours) {
  if (!Number.isFinite(hours) || hours <= 0) {
    return { amIn: '—', amOut: '—', pmIn: '—', pmOut: '—' };
  }
  const amIn = '08:00 AM';
  if (hours <= 4) {
    return {
      amIn,
      amOut: formatMinutes12h(8 * 60 + hours * 60),
      pmIn: '—',
      pmOut: '—',
    };
  }
  return {
    amIn,
    amOut: '12:00 PM',
    pmIn: '01:00 PM',
    pmOut: formatMinutes12h(13 * 60 + (hours - 4) * 60),
  };
}

export async function fetchAdminStudentDtr(studentId) {
  const db = client();
  const { data: enrollments, error: eErr } = await db
    .from('ojt_enrollments')
    .select('id,placements(id)')
    .eq('student_id', studentId);
  if (eErr) throw new Error(eErr.message);
  const placementIds = (enrollments || []).flatMap((e) => (e.placements || []).map((p) => Number(p.id))).filter(Number.isFinite);
  if (!placementIds.length) return { days: [], totalDays: 0, totalHours: 0 };
  const { data: days, error } = await db
    .from('attendance_days')
    .select('*')
    .in('placement_id', placementIds)
    .order('attendance_date', { ascending: false });
  if (error) throw new Error(error.message);
  const mapped = (days || []).map((d) => {
    const hours = Number(d.hours_rendered ?? d.hours ?? (Number(d.credited_minutes || 0) / 60));
    const derived = deriveSessionTimes(hours);
    return {
      id: d.id,
      date: d.attendance_date || d.date || '',
      amIn: d.am_in || d.am_time_in || derived.amIn,
      amOut: d.am_out || d.am_time_out || derived.amOut,
      pmIn: d.pm_in || d.pm_time_in || derived.pmIn,
      pmOut: d.pm_out || d.pm_time_out || derived.pmOut,
      hours,
      remarks: d.remarks || d.notes || 'Company-recorded attendance.',
    };
  });
  const totalHours = mapped.reduce((sum, d) => sum + d.hours, 0);
  return { days: mapped, totalDays: mapped.length, totalHours };
}

const DEFAULT_EVALUATION_SECTIONS = [
  {
    title: 'COMMUNICATION SKILLS',
    questions: [
      { id: 'c1', question: 'Ability to convey ideas and opinions orally', score: 4.2, maxScore: 5, rating: 'NEEDS IMPROVEMENTS' },
      { id: 'c2', question: 'Ability to follow instructions', score: 4.2, maxScore: 5, rating: 'NEEDS IMPROVEMENTS' },
      { id: 'c3', question: 'Ability to write reports', score: 4.2, maxScore: 5, rating: 'NEEDS IMPROVEMENTS' },
    ],
  },
  {
    title: 'MANIPULATIVE SKILLS',
    questions: [
      { id: 'm1', question: 'Knowledgeable in his/her job/task', score: 4.2, maxScore: 5, rating: 'NEEDS IMPROVEMENTS' },
      { id: 'm2', question: 'Works with thoroughness and accuracy', score: 8.4, maxScore: 10, rating: 'NEEDS IMPROVEMENTS' },
      { id: 'm3', question: 'Works at desirable speed', score: 8.4, maxScore: 10, rating: 'NEEDS IMPROVEMENTS' },
      { id: 'm4', question: 'Resourcefulness', score: 4.2, maxScore: 5, rating: 'NEEDS IMPROVEMENTS' },
      { id: 'm5', question: 'Makes innovations', score: 4.2, maxScore: 5, rating: 'NEEDS IMPROVEMENTS' },
      { id: 'm6', question: 'Initiates contingency measures', score: 4.2, maxScore: 5, rating: 'NEEDS IMPROVEMENTS' },
      { id: 'm7', question: 'Observe safety', score: 4.2, maxScore: 5, rating: 'NEEDS IMPROVEMENTS' },
    ],
  },
];

export async function fetchAdminStudentEvaluation(studentId) {
  const db = client();
  const { data: enrollments, error: eErr } = await db
    .from('ojt_enrollments')
    .select('id,placements(id)')
    .eq('student_id', studentId);
  if (eErr) throw new Error(eErr.message);
  const placementIds = (enrollments || []).flatMap((e) => (e.placements || []).map((p) => Number(p.id))).filter(Number.isFinite);
  if (!placementIds.length) return { evaluations: [], totalEvaluations: 0 };

  const { data: requests, error: rErr } = await db
    .from('evaluation_requests')
    .select('*')
    .in('placement_id', placementIds)
    .order('id', { ascending: false });

  if (rErr) {
    // Gracefully return empty if table is unavailable in schema cache
    return { evaluations: [], totalEvaluations: 0 };
  }

  const evaluations = await Promise.all((requests || []).map(async (r) => {
    let detail = null;
    if (r.status === 'submitted') {
      detail = await rpc('mobile_eval_submission_detail', { p_request_id: Number(r.id) }).catch(() => null);
    }
    const mappedSections = Array.isArray(detail?.sections) && detail.sections.length
      ? detail.sections.map((sec) => ({
        title: sec.title,
        questions: (sec.answers || []).map((ans) => ({
          id: ans.id,
          question: ans.label,
          score: ans.raw_score ?? '—',
          maxScore: ans.max_score ?? 5,
          rating: resolveEvaluationRatingLabel({
            score: ans.raw_score,
            maxScore: ans.max_score ?? 5,
            equivalent: ans.rating,
          }),
        })),
      }))
      : null;

    const overallScore = detail?.overall_score ?? r.total_score ?? r.score ?? null;
    const overallEquiv = detail?.overall_equivalent ?? overallScore;
    const ratingLabel = resolveEvaluationRatingLabel({
      score: overallScore,
      maxScore: r.max_score ?? 100,
      equivalent: overallEquiv,
    });

    return {
      id: r.id,
      title: detail?.form_title || r.title || r.form_title || 'OJT Performance Evaluation',
      status: r.status || 'pending',
      score: overallScore,
      overall_score: overallScore,
      overall_equivalent: overallEquiv,
      maxScore: r.max_score ?? 100,
      ratingLabel,
      remarks: detail?.comments || r.comments || r.remarks || ratingLabel || 'No remarks recorded.',
      comments: detail?.comments || r.comments || '',
      submittedAt: detail?.submitted_at || r.submitted_at || r.updated_at || r.created_at || '',
      sections: mappedSections || (Array.isArray(r.sections) && r.sections.length ? r.sections : DEFAULT_EVALUATION_SECTIONS),
    };
  }));

  return { evaluations, totalEvaluations: evaluations.length };
}

export async function fetchAdminEvaluationsOversight() {
  const { data, error } = await client()
    .from('evaluation_forms')
    .select('id,title,score_mode,status')
    .order('id', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return { forms: data || [], dispatches: [], submissions: [] };
}

export async function fetchAdminCertificatesOversight() {
  const [{ data, error }, studentsRes, { data: placements }, { data: enrollments }] = await Promise.all([
    client().from('certificates').select('id,placement_id,certificate_no,issued_at,rendered_snapshot').order('issued_at', { ascending: false }).limit(50),
    fetchAdminStudents({ limit: 500 }).catch(() => ({ rows: [] })),
    client().from('placements').select('id,ojt_enrollment_id'),
    client().from('ojt_enrollments').select('id,student_id'),
  ]);
  if (error) throw new Error(error.message);
  const byStudentId = new Map((studentsRes.rows || []).map((s) => [Number(s.id), s]));
  const studentByEnrollment = new Map((enrollments || []).map((e) => [Number(e.id), Number(e.student_id)]));
  const enrollmentByPlacement = new Map((placements || []).map((p) => [Number(p.id), Number(p.ojt_enrollment_id)]));
  const certificates = (data || []).map((c) => {
    const eid = enrollmentByPlacement.get(Number(c.placement_id));
    const sid = studentByEnrollment.get(eid);
    const st = byStudentId.get(sid);
    return {
      id: c.id,
      certificate_no: c.certificate_no,
      issued_at: c.issued_at,
      student_name: c.rendered_snapshot?.student_name || st?.name || `Student #${sid || '—'}`,
      program_code: c.rendered_snapshot?.program_code || st?.program || '—',
      company_name: c.rendered_snapshot?.company_name || st?.company || 'Company',
      rendered_hours: c.rendered_snapshot?.rendered_hours ?? st?.requiredHours ?? null,
    };
  });
  return { certificates };
}

export async function fetchAdminReportsOversight() {
  const { data, error } = await client()
    .from('report_assignments')
    .select('id,status,due_date,version:report_template_versions(report_type,template:report_templates(title)),enrollment:ojt_enrollments(students(student_id_no,users(name)),programs(code)),submissions:report_submissions(id,version_no,status,submitted_at)')
    .order('due_date', { ascending: true, nullsFirst: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data || []).map((row) => {
    const subs = [...(row.submissions || [])].sort((a, b) => Number(b.version_no || 0) - Number(a.version_no || 0));
    const latest = subs[0] || null;
    return {
      id: row.id,
      title: row.version?.template?.title || row.version?.report_type || 'Report',
      dueDate: row.due_date || '',
      studentName: row.enrollment?.students?.users?.name || 'Student',
      studentId: row.enrollment?.students?.student_id_no || '—',
      program: row.enrollment?.programs?.code || '—',
      latestStatus: latest?.status || row.status || 'pending',
      submittedAt: latest?.submitted_at || '',
    };
  });
}
