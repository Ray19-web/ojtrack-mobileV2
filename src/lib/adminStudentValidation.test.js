const assert = require('node:assert/strict');
const test = require('node:test');
const {
  formatProgramChoiceLabel,
  formatStudentDisplayName,
  resolveStudentCoordinatorId,
  validateStudentAssignmentInput,
  validateStudentCreateInput,
  validateStudentProfileInput,
} = require('./adminStudentValidation');

test('formatProgramChoiceLabel renders CODE — Name without duplicating code', () => {
  assert.equal(
    formatProgramChoiceLabel({ code: 'BSIT', name: 'Bachelor of Science in Information Technology' }),
    'BSIT — Bachelor of Science in Information Technology',
  );
  assert.equal(
    formatProgramChoiceLabel({ code: 'BSESM', name: 'BSESM — Bachelor of Science in Energy Systems Management' }),
    'BSESM — Bachelor of Science in Energy Systems Management',
  );
  assert.equal(
    formatProgramChoiceLabel({ code: 'BSTCM', name: 'Bachelor of Science in Technology Communication Management' }, true),
    'BSTCM — Bachelor of Science in Technology Communication Management (Inactive)',
  );
  assert.equal(formatProgramChoiceLabel(null), '');
});

test('formatStudentDisplayName formats institutional LAST, FIRST MIDDLE and falls back cleanly', () => {
  assert.equal(
    formatStudentDisplayName({ firstName: 'Stephanie', middleName: '', lastName: 'Almonisid', fallbackName: 'Old' }),
    'Almonisid, Stephanie',
  );
  assert.equal(
    formatStudentDisplayName({ firstName: 'Hilary Jane', middleName: 'F.', lastName: 'Alo' }),
    'Alo, Hilary Jane F.',
  );
  assert.equal(
    formatStudentDisplayName({ firstName: '', middleName: '', lastName: '', fallbackName: ' Legacy Student ' }),
    'Legacy Student',
  );
});

test('resolveStudentCoordinatorId matches program coordinator or returns null', () => {
  const programs = [{ id: 1, code: 'BSIT', coordinator_id: 12 }, { id: 2, code: 'BSTCM' }];
  assert.equal(resolveStudentCoordinatorId(1, programs), 12);
  assert.equal(resolveStudentCoordinatorId(2, programs), null);
  assert.equal(resolveStudentCoordinatorId(99, programs), null);
});

test('validateStudentCreateInput validates fields, resolves coordinator, and rejects invalid inputs', () => {
  const programs = [{ id: 3, code: 'BSIT', coordinator_id: 7 }];
  const ok = validateStudentCreateInput({
    first: ' Juan ',
    middle: 'R.',
    last: 'Dela Cruz',
    studentId: '2023-00123',
    email: '',
    programId: 3,
    termId: 5,
    year: '4th Year',
    hours: '486',
    phone: '09171234567',
    programs,
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.value.displayName, 'Dela Cruz, Juan R.');
  assert.equal(ok.value.coordinatorId, 7);
  assert.equal(ok.value.requiredHours, 486);

  assert.equal(
    validateStudentCreateInput({ first: 'Juan', last: 'Cruz', studentId: '-bad', programId: 3, termId: 5, year: '4th Year', hours: '486' }).valid,
    false,
  );
  assert.equal(
    validateStudentCreateInput({ first: 'Juan', last: 'Cruz', studentId: '2023-01', email: 'not-email', programId: 3, termId: 5, year: '4th Year', hours: '486' }).valid,
    false,
  );
  assert.equal(
    validateStudentCreateInput({ first: 'Juan', last: 'Cruz', studentId: '2023-01', programId: '', termId: 5, year: '4th Year', hours: '486' }).valid,
    false,
  );
  assert.equal(
    validateStudentCreateInput({ first: 'Juan', last: 'Cruz', studentId: '2023-01', programId: 3, termId: 5, year: '4th Year', hours: '0' }).valid,
    false,
  );
});

test('validateStudentProfileInput recomputes name and checks required student fields and extensions', () => {
  const valid = validateStudentProfileInput({
    id: 10,
    name: 'STALE NAME',
    firstName: 'Maria',
    middleName: 'C.',
    lastName: 'Santos',
    studentIdNo: '2023308107',
    email: 'maria@ustp.edu.ph',
    contactNumber: '09170001111',
    programId: 2,
    yearLevel: '4th Year',
    nameExtensions: [{ type: 'NAME_SUFFIX', value: ' Jr. ' }],
    activeTerm: true,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.value.name, 'Santos, Maria C.');
  assert.deepEqual(valid.value.nameExtensions, [{ type: 'NAME_SUFFIX', value: 'Jr.' }]);

  const missingLast = validateStudentProfileInput({
    id: 10,
    firstName: 'Maria',
    lastName: '',
    studentIdNo: '2023308107',
    programId: 2,
    yearLevel: '4th Year',
  });
  assert.equal(missingLast.valid, false);
  assert.equal(missingLast.issues.name, 'Enter both first and last name.');

  const emptyExt = validateStudentProfileInput({
    id: 10,
    firstName: 'Maria',
    lastName: 'Santos',
    studentIdNo: '2023308107',
    programId: 2,
    yearLevel: '4th Year',
    nameExtensions: [{ type: 'NAME_SUFFIX', value: '  ' }],
  });
  assert.equal(emptyExt.valid, false);
  assert.ok(emptyExt.issues.extensions);
});

test('validateStudentAssignmentInput validates active term, hours, company, and status', () => {
  const unassigned = validateStudentAssignmentInput({
    id: 10,
    programId: 2,
    companyId: '',
    ojtStatus: 'pending',
    requiredHours: '486',
    activeTerm: true,
  });
  assert.equal(unassigned.valid, true);
  assert.equal(unassigned.value.companyId, null);

  const assigned = validateStudentAssignmentInput({
    id: 10,
    programId: 2,
    companyId: 8,
    ojtStatus: 'ongoing',
    requiredHours: '500',
    activeTerm: true,
  });
  assert.equal(assigned.valid, true);
  assert.equal(assigned.value.companyId, 8);

  assert.equal(
    validateStudentAssignmentInput({ id: 10, programId: 2, companyId: '', ojtStatus: 'ongoing', requiredHours: '486', activeTerm: false }).valid,
    false,
  );
  assert.equal(
    validateStudentAssignmentInput({ id: 10, programId: 2, companyId: '', ojtStatus: 'invalid_status', requiredHours: '486', activeTerm: true }).valid,
    false,
  );
  assert.equal(
    validateStudentAssignmentInput({ id: 10, programId: 2, companyId: '', ojtStatus: 'ongoing', requiredHours: '-10', activeTerm: true }).valid,
    false,
  );
});
