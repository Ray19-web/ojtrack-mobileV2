const STUDENT_ID_RE = /^[A-Za-z0-9][A-Za-z0-9-]{0,29}$/;
const EMAIL_RE = /^\S+@\S+\.\S+$/;
const OJT_STATUSES = ['pending', 'not_started', 'ongoing', 'on_hold', 'completed', 'withdrawn'];

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function formatStudentDisplayName({ firstName = '', middleName = '', lastName = '', fallbackName = '' }) {
  const first = cleanText(firstName);
  const middle = cleanText(middleName);
  const last = cleanText(lastName);
  if (last && first) {
    return `${last}, ${[first, middle].filter(Boolean).join(' ')}`;
  }
  const combined = [first, middle, last].filter(Boolean).join(' ');
  if (combined) return combined;
  return cleanText(fallbackName);
}

function formatProgramChoiceLabel(program, inactive = false) {
  if (!program || typeof program !== 'object') return '';
  const code = cleanText(program.code);
  const name = cleanText(program.name);
  let base = '';
  if (code && name) {
    base = name.startsWith(`${code} — `) || name.startsWith(`${code} - `) ? name : `${code} — ${name}`;
  } else {
    base = name || code;
  }
  if (!base) return '';
  return inactive ? `${base} (Inactive)` : base;
}

function resolveStudentCoordinatorId(programId, programs = []) {
  const numericProgramId = Number(programId);
  if (!Number.isFinite(numericProgramId) || numericProgramId <= 0 || !Array.isArray(programs)) {
    return null;
  }
  const match = programs.find((item) => Number(item.id) === numericProgramId);
  const coordId = Number(match?.coordinator_id);
  return Number.isFinite(coordId) && coordId > 0 ? coordId : null;
}

function validateStudentCreateInput({
  first = '',
  middle = '',
  last = '',
  studentId = '',
  email = '',
  programId = '',
  termId = '',
  year = '',
  hours = '',
  phone = '',
  programs = [],
}) {
  const cleanFirst = cleanText(first);
  const cleanMiddle = cleanText(middle);
  const cleanLast = cleanText(last);
  const cleanStudentId = cleanText(studentId);
  const cleanEmail = cleanText(email);
  const cleanYear = cleanText(year);
  const cleanPhone = cleanText(phone);
  const numericProgramId = Number(programId);
  const numericTermId = Number(termId);
  const numericHours = Number(hours);

  if (!cleanFirst || !cleanLast) {
    return { valid: false, error: 'Enter first and last name.' };
  }
  if (cleanFirst.length > 60 || cleanMiddle.length > 60 || cleanLast.length > 60) {
    return { valid: false, error: 'Student name parts must be 60 characters or fewer.' };
  }
  if (!STUDENT_ID_RE.test(cleanStudentId)) {
    return { valid: false, error: 'Enter a valid student ID (letters, numbers, and hyphens, up to 30 characters).' };
  }
  if (cleanEmail && (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 150)) {
    return { valid: false, error: 'Enter a valid email address or leave it blank.' };
  }
  if (!Number.isFinite(numericProgramId) || numericProgramId <= 0) {
    return { valid: false, error: 'Select an active academic program.' };
  }
  if (!Number.isFinite(numericTermId) || numericTermId <= 0) {
    return { valid: false, error: 'Select an active academic term.' };
  }
  if (!cleanYear || cleanYear.length > 20) {
    return { valid: false, error: 'Enter a year level (up to 20 characters).' };
  }
  if (!Number.isFinite(numericHours) || numericHours <= 0 || numericHours > 9999) {
    return { valid: false, error: 'Enter required training hours between 1 and 9999.' };
  }
  if (cleanPhone.length > 20) {
    return { valid: false, error: 'Contact number must be 20 characters or fewer.' };
  }

  return {
    valid: true,
    error: '',
    value: {
      firstName: cleanFirst,
      middleName: cleanMiddle,
      lastName: cleanLast,
      displayName: formatStudentDisplayName({
        firstName: cleanFirst,
        middleName: cleanMiddle,
        lastName: cleanLast,
      }),
      studentIdNo: cleanStudentId,
      email: cleanEmail,
      programId: numericProgramId,
      termId: numericTermId,
      coordinatorId: resolveStudentCoordinatorId(numericProgramId, programs),
      yearLevel: cleanYear,
      requiredHours: numericHours,
      contactNumber: cleanPhone,
    },
  };
}

function validateStudentProfileInput({
  id,
  name = '',
  firstName = '',
  middleName = '',
  lastName = '',
  studentIdNo = '',
  email = '',
  contactNumber = '',
  programId = '',
  yearLevel = '',
  nameExtensions = [],
  activeTerm = true,
}) {
  const issues = {};
  const cleanFirst = cleanText(firstName);
  const cleanMiddle = cleanText(middleName);
  const cleanLast = cleanText(lastName);
  const cleanFallback = cleanText(name);
  const cleanStudentId = cleanText(studentIdNo);
  const cleanEmail = cleanText(email);
  const cleanPhone = cleanText(contactNumber);
  const cleanYear = cleanText(yearLevel);
  const numericProgramId = Number(programId);
  const hasParts = Boolean(cleanFirst || cleanMiddle || cleanLast);

  if (hasParts && (!cleanFirst || !cleanLast)) {
    issues.name = 'Enter both first and last name.';
  } else if (!hasParts && !cleanFallback) {
    issues.name = 'Student name is required.';
  }

  if (!STUDENT_ID_RE.test(cleanStudentId)) {
    issues.studentIdNo = 'Use 1–30 letters, numbers, or hyphens starting with a letter or digit.';
  }

  if (cleanEmail && (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 150)) {
    issues.email = 'Enter a valid email address or leave it blank.';
  }

  if (cleanPhone.length > 20) {
    issues.contactNumber = 'Contact number must be 20 characters or fewer.';
  }

  if ((activeTerm || programId) && (!Number.isFinite(numericProgramId) || numericProgramId <= 0)) {
    issues.programId = 'Select an academic program.';
  }

  if (activeTerm && (!cleanYear || cleanYear.length > 20)) {
    issues.yearLevel = 'Enter a year level (up to 20 characters).';
  } else if (cleanYear.length > 20) {
    issues.yearLevel = 'Year level must be 20 characters or fewer.';
  }

  const rawExtensions = Array.isArray(nameExtensions) ? nameExtensions : [];
  if (rawExtensions.length > 10) {
    issues.extensions = 'Up to 10 name extensions are allowed.';
  } else if (rawExtensions.some((row) => !row || !row.type || !cleanText(row.value))) {
    issues.extensions = 'Every name extension needs a type and value.';
  }

  const cleanExtensions = rawExtensions
    .slice(0, 10)
    .map((row) => ({ type: row?.type || 'NAME_SUFFIX', value: cleanText(row?.value) }));

  const firstIssue = Object.values(issues)[0] || '';
  return {
    valid: Object.keys(issues).length === 0,
    issues,
    error: firstIssue,
    value: {
      id,
      name: formatStudentDisplayName({
        firstName: cleanFirst,
        middleName: cleanMiddle,
        lastName: cleanLast,
        fallbackName: cleanFallback,
      }),
      firstName: cleanFirst,
      middleName: cleanMiddle,
      lastName: cleanLast,
      studentIdNo: cleanStudentId,
      email: cleanEmail,
      contactNumber: cleanPhone,
      programId: Number.isFinite(numericProgramId) && numericProgramId > 0 ? numericProgramId : 0,
      yearLevel: cleanYear,
      nameExtensions: cleanExtensions,
    },
  };
}

function validateStudentAssignmentInput({
  id,
  programId = '',
  companyId = '',
  ojtStatus = 'pending',
  requiredHours = '',
  activeTerm = true,
}) {
  if (!activeTerm) {
    return { valid: false, error: 'No active academic term is configured, so assignment cannot be changed.' };
  }
  const numericProgramId = Number(programId);
  if (!Number.isFinite(numericProgramId) || numericProgramId <= 0) {
    return { valid: false, error: 'Select an academic program.' };
  }
  const hasCompany = companyId !== '' && companyId !== null && companyId !== undefined;
  const numericCompanyId = hasCompany ? Number(companyId) : null;
  if (hasCompany && (!Number.isFinite(numericCompanyId) || numericCompanyId <= 0)) {
    return { valid: false, error: 'Select a valid partner company or Unassigned.' };
  }
  if (!OJT_STATUSES.includes(ojtStatus)) {
    return { valid: false, error: 'Select a valid OJT status.' };
  }
  const numericHours = Number(requiredHours);
  if (!Number.isFinite(numericHours) || numericHours <= 0 || numericHours > 9999) {
    return { valid: false, error: 'Enter a positive number of required training hours (1–9999).' };
  }

  return {
    valid: true,
    error: '',
    value: {
      id,
      programId: numericProgramId,
      companyId: numericCompanyId,
      ojtStatus,
      requiredHours: numericHours,
    },
  };
}

module.exports = {
  EMAIL_RE,
  OJT_STATUSES,
  STUDENT_ID_RE,
  formatProgramChoiceLabel,
  formatStudentDisplayName,
  resolveStudentCoordinatorId,
  validateStudentAssignmentInput,
  validateStudentCreateInput,
  validateStudentProfileInput,
};
