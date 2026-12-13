const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_REQUIREMENTS_WORKSPACE_MESSAGE,
  parseCoordinatorReportReviews,
  parseCoordinatorRequirementReviews,
  parseStudentReports,
  parseStudentRequirements,
} = require('./requirementsWorkspaceContract');

test('student requirements parser accepts consumed fields and preserves unrelated properties', () => {
  const data = [{
    id: 8,
    status: 'assigned',
    due_date: '2026-12-10',
    assignment_note: 'Submit a copy',
    version: {
      description: 'Instructions',
      instructions: 'Upload a PDF',
      definition: { title: 'Resume' },
    },
    submissions: [{
      id: 12,
      version_no: 2,
      status: 'returned',
      review_notes: 'Please revise',
      attachment_id: 'file-1',
    }],
    extra: true,
  }];

  assert.strictEqual(parseStudentRequirements(data), data);
});

test('student requirements parser accepts an empty list and nullable optional fields', () => {
  assert.deepEqual(parseStudentRequirements([]), []);
  assert.doesNotThrow(() => parseStudentRequirements([{
    id: 'assignment-1',
    status: 'assigned',
    due_date: null,
    assignment_note: null,
    version: null,
    submissions: [{
      id: 'submission-1',
      version_no: 1,
      status: 'submitted',
      review_notes: null,
      attachment_id: null,
    }],
  }]));
});

test('student requirements parser rejects malformed assignment and submission fields', () => {
  const invalidCases = [
    null,
    {},
    [null],
    [{ id: {}, status: 'assigned', submissions: [] }],
    [{ id: 1, status: null, submissions: [] }],
    [{ id: 1, status: 'assigned', due_date: 42, submissions: [] }],
    [{ id: 1, status: 'assigned', version: [], submissions: [] }],
    [{ id: 1, status: 'assigned', version: { definition: { title: 2 } }, submissions: [] }],
    [{ id: 1, status: 'assigned', submissions: {} }],
    [{ id: 1, status: 'assigned', submissions: [null] }],
    [{ id: 1, status: 'assigned', submissions: [{ id: 2, version_no: '1', status: 'submitted' }] }],
    [{ id: 1, status: 'assigned', submissions: [{ id: 2, version_no: 1, status: 'submitted', attachment_id: {} }] }],
  ];

  for (const data of invalidCases) {
    assert.throws(() => parseStudentRequirements(data), { message: INVALID_REQUIREMENTS_WORKSPACE_MESSAGE });
  }
});

test('coordinator requirement parser sorts versions and keeps only attached submitted reviews', () => {
  const data = [{
    id: 'assignment-1',
    version: { definition: { title: 'Resume' } },
    enrollment: { students: { student_id_no: '2022-01234', users: { name: 'Student Name' } } },
    submissions: [
      { id: 'older', version_no: 1, status: 'submitted', attachment_id: 'old-file' },
      {
        id: 'latest',
        version_no: 2,
        status: 'submitted',
        submitted_at: '2026-12-01T10:00:00Z',
        review_notes: null,
        attachment_id: 'new-file',
        attachment: { original_filename: 'resume.pdf' },
      },
    ],
    extra: true,
  }, {
    id: 'assignment-2',
    submissions: [{ id: 'returned', version_no: 1, status: 'returned', attachment_id: 'file' }],
  }, {
    id: 'assignment-3',
    submissions: [{ id: 'no-file', version_no: 1, status: 'submitted', attachment_id: null }],
  }];

  const result = parseCoordinatorRequirementReviews(data);
  assert.deepEqual(result.map((assignment) => assignment.id), ['assignment-1']);
  assert.deepEqual(result[0].submissions.map((submission) => submission.id), ['latest', 'older']);
  assert.equal(result[0].extra, true);
  assert.strictEqual(data[0].submissions[0].id, 'older');
});

test('coordinator requirement parser accepts empty results and nullable relationships', () => {
  assert.deepEqual(parseCoordinatorRequirementReviews([]), []);
  assert.deepEqual(parseCoordinatorRequirementReviews([{
    id: 1,
    version: null,
    enrollment: null,
    submissions: [],
  }]), []);
});

test('coordinator requirement parser rejects malformed consumed review fields', () => {
  const invalidCases = [
    null,
    {},
    [null],
    [{ id: {}, submissions: [] }],
    [{ id: 1, version: [], submissions: [] }],
    [{ id: 1, version: { definition: { title: 2 } }, submissions: [] }],
    [{ id: 1, enrollment: { students: [] }, submissions: [] }],
    [{ id: 1, enrollment: { students: { users: { name: 2 } } }, submissions: [] }],
    [{ id: 1, submissions: {} }],
    [{ id: 1, submissions: [{ id: 2, version_no: '1', status: 'submitted' }] }],
    [{ id: 1, submissions: [{ id: 2, version_no: 1, status: null }] }],
    [{ id: 1, submissions: [{ id: 2, version_no: 1, status: 'submitted', submitted_at: 4 }] }],
    [{ id: 1, submissions: [{ id: 2, version_no: 1, status: 'submitted', attachment: { original_filename: 3 } }] }],
  ];

  for (const data of invalidCases) {
    assert.throws(() => parseCoordinatorRequirementReviews(data), { message: INVALID_REQUIREMENTS_WORKSPACE_MESSAGE });
  }
});

test('student report parser accepts consumed fields and preserves unrelated properties', () => {
  const data = [{
    id: 'assignment-1',
    status: 'assigned',
    due_date: '2026-12-10',
    assigned_at: '2026-11-20T10:00:00Z',
    version: { instructions: 'Write a report.', template: { title: 'Monthly report' } },
    submissions: [{
      id: 'submission-1',
      version_no: 1,
      status: 'returned',
      student_note: 'Attached is my report.',
      review_notes: 'Please revise.',
      submitted_at: '2026-12-01T10:00:00Z',
      attachment_id: 'file-1',
    }],
    unrelated: true,
  }];

  assert.strictEqual(parseStudentReports(data), data);
});

test('student report parser accepts empty results and nullable optional fields', () => {
  assert.deepEqual(parseStudentReports([]), []);
  assert.doesNotThrow(() => parseStudentReports([{
    id: 1,
    status: 'assigned',
    due_date: null,
    assigned_at: null,
    version: null,
    submissions: [],
  }]));
});

test('student report parser rejects malformed assignment and submission values', () => {
  for (const data of [
    null,
    {},
    [null],
    [{ id: {}, submissions: [] }],
    [{ id: 1, submissions: [] }],
    [{ id: 1, version: [], submissions: [] }],
    [{ id: 1, version: { template: { title: 3 } }, submissions: [] }],
    [{ id: 1, submissions: {} }],
    [{ id: 1, submissions: [null] }],
    [{ id: 1, submissions: [{ id: 2, version_no: '1', status: 'submitted' }] }],
    [{ id: 1, submissions: [{ id: 2, version_no: 1, status: 'submitted', student_note: {} }] }],
    [{ id: 1, submissions: [{ id: 2, version_no: 1, status: 'submitted', attachment_id: {} }] }],
  ]) {
    assert.throws(() => parseStudentReports(data), { message: INVALID_REQUIREMENTS_WORKSPACE_MESSAGE });
  }
});

test('coordinator report parser preserves latest-submission sorting and submitted filtering', () => {
  const data = [{
    id: 'assignment-1',
    version: { template: { title: 'Monthly report' } },
    enrollment: { students: { student_id_no: '2022-01234', users: { name: 'Student Name' } } },
    submissions: [
      { id: 'older', version_no: 1, status: 'submitted' },
      { id: 'latest', version_no: 2, status: 'submitted', submitted_at: '2026-12-01T10:00:00Z' },
    ],
  }, {
    id: 'assignment-2',
    submissions: [{ id: 'returned', version_no: 1, status: 'returned' }],
  }];

  const result = parseCoordinatorReportReviews(data);
  assert.deepEqual(result.map((assignment) => assignment.id), ['assignment-1']);
  assert.deepEqual(result[0].submissions.map((submission) => submission.id), ['latest', 'older']);
  assert.strictEqual(data[0].submissions[0].id, 'older');
});

test('coordinator report parser rejects malformed consumed relationships', () => {
  for (const data of [
    [{ id: 1, enrollment: { students: [] }, submissions: [] }],
    [{ id: 1, enrollment: { students: { users: { name: 7 } } }, submissions: [] }],
  ]) {
    assert.throws(() => parseCoordinatorReportReviews(data), { message: INVALID_REQUIREMENTS_WORKSPACE_MESSAGE });
  }
});
