import { supabase } from './supabase';

function client() {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  return supabase;
}

export async function fetchCoordinatorStudentsWorkspace() {
  const db = client();
  const { data: me, error: meErr } = await db.rpc('mobile_me');
  if (meErr || !me) throw new Error(meErr?.message || 'Could not load coordinator profile.');

  const [{ data: coord }, { data: term }, { data: companies }, { data: programs }] = await Promise.all([
    db.from('coordinators').select('id,department,coordinator_id_no').eq('user_id', me.id).maybeSingle(),
    db.from('academic_terms').select('id,academic_year_start,academic_year_end,semester').eq('status', 'active').limit(1).maybeSingle(),
    db.from('companies').select('id,company_name,supervisor_name').eq('status', 'active').order('company_name'),
    db.from('programs').select('id,code,name').eq('status', 'active').order('code'),
  ]);

  const companyById = new Map((companies || []).map((c) => [Number(c.id), c]));
  const programById = new Map((programs || []).map((p) => [Number(p.id), p]));

  const { data: enrollments, error: eErr } = await db
    .from('ojt_enrollments')
    .select('id,student_id,program_id,academic_term_id,coordinator_id,status,required_hours,placements(*)')
    .order('id', { ascending: false });
  if (eErr) throw new Error(eErr.message);

  // Deduplicate by student_id (keeping the newest enrollment per student) so students from earlier terms are not hidden
  const seenStudents = new Set();
  const myEnrollments = (enrollments || []).filter((e) => {
    const sid = Number(e.student_id);
    if (seenStudents.has(sid)) return false;
    seenStudents.add(sid);
    return true;
  });

  const enrolledStudentIds = new Set(myEnrollments.map((e) => Number(e.student_id)));
  const placementIds = myEnrollments.flatMap((e) => (e.placements || []).map((p) => Number(p.id))).filter(Number.isFinite);

  const [{ data: studentsData }, { data: attDays }] = await Promise.all([
    db.from('students').select('id,user_id,student_id_no,contact_number,is_archived,users!inner(id,name,status)').eq('is_archived', 0),
    placementIds.length
      ? db.from('attendance_days').select('placement_id,credited_minutes').in('placement_id', placementIds)
      : Promise.resolve({ data: [] }),
  ]);

  const hoursByPlacement = new Map();
  (attDays || []).forEach((d) => {
    const pid = Number(d.placement_id);
    hoursByPlacement.set(pid, (hoursByPlacement.get(pid) || 0) + Number(d.credited_minutes || 0) / 60);
  });

  const studentById = new Map((studentsData || []).map((s) => [Number(s.id), s]));

  const students = myEnrollments.map((e) => {
    const st = studentById.get(Number(e.student_id));
    const placement = (e.placements || []).find((p) => ['active', 'completed', 'planned', 'on_hold'].includes(p.status)) || e.placements?.[0] || null;
    const company = placement ? companyById.get(Number(placement.company_id)) : null;
    const prog = programById.get(Number(e.program_id));
    const rendered = placement ? Math.round((hoursByPlacement.get(Number(placement.id)) || 0) * 10) / 10 : 0;
    return {
      id: Number(e.student_id),
      enrollmentId: Number(e.id),
      placementId: placement ? Number(placement.id) : null,
      studentId: st?.student_id_no || '—',
      name: st?.users?.name || 'Student',
      program: prog?.code || coord?.department || '—',
      programId: Number(e.program_id),
      companyId: placement?.company_id ? Number(placement.company_id) : null,
      company: company?.company_name || '',
      supervisor: company?.supervisor_name || '',
      status: e.status || 'pending',
      required: Number(e.required_hours || 486),
      rendered,
      startDate: placement?.start_date || placement?.ojt_start_date || '',
      endDate: placement?.end_date || placement?.ojt_end_date || '',
    };
  });

  const availableStudents = (studentsData || [])
    .filter((s) => s.users?.status === 'active' && !enrolledStudentIds.has(Number(s.id)))
    .map((s) => ({
      id: Number(s.id),
      studentId: s.student_id_no || '—',
      name: s.users?.name || 'Student',
    }));

  return {
    coordinator: coord || null,
    activeTerm: term || null,
    students,
    availableStudents,
    availableCompanies: (companies || []).map((c) => ({ id: Number(c.id), name: c.company_name })),
    programs: programs || [],
  };
}

export async function saveCoordinatorStudentAssignment({
  enrollmentId = null,
  companyId = null,
  ojtStatus = 'pending',
  requiredHours = 486,
  startDate = null,
  endDate = null,
}) {
  const db = client();
  const hrs = Number(requiredHours);
  if (!Number.isFinite(hrs) || hrs < 1 || hrs > 9999) {
    throw new Error('Required hours must be between 1 and 9999.');
  }
  if (startDate && endDate && endDate < startDate) {
    throw new Error('The OJT end date cannot be earlier than the start date.');
  }
  const { error } = await db.rpc('mobile_coordinator_save_assignment', {
    p_enrollment_id: Number(enrollmentId),
    p_company_id: companyId ? Number(companyId) : null,
    p_ojt_status: ojtStatus,
    p_required_hours: hrs,
  });
  if (error) throw new Error(error.message);
  return { enrollmentId: Number(enrollmentId) };
}
