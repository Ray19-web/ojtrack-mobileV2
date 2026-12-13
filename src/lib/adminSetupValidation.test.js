const assert = require('node:assert/strict');
const test = require('node:test');
const {
  isValidIsoDate,
  normalizePersonName,
  resolveCoordinatorProgramCode,
  validateProgramInput,
  validateTermInput,
} = require('./adminSetupValidation');

test('isValidIsoDate validates real calendar dates including leap years', () => {
  assert.equal(isValidIsoDate('2024-02-29'), true);
  assert.equal(isValidIsoDate('2026-08-15'), true);
  assert.equal(isValidIsoDate('2026-02-29'), false);
  assert.equal(isValidIsoDate('2026-02-31'), false);
  assert.equal(isValidIsoDate('2026-13-01'), false);
  assert.equal(isValidIsoDate('2026-00-10'), false);
  assert.equal(isValidIsoDate('08-15-2026'), false);
});

test('validateTermInput checks year bounds, calendar dates, and date ordering', () => {
  const valid = validateTermInput({ year: '2026', semester: '1st', startsOn: ' 2026-08-01 ', endsOn: '2026-12-15' });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value, {
    yearStart: 2026,
    semester: '1st',
    startsOn: '2026-08-01',
    endsOn: '2026-12-15',
  });

  const badDate = validateTermInput({ year: '2026', semester: '2nd', startsOn: '2026-02-30', endsOn: '' });
  assert.equal(badDate.valid, false);
  assert.equal(badDate.issues.startsOn, 'Enter a valid date (YYYY-MM-DD).');

  const inverted = validateTermInput({ year: '2026', semester: '1st', startsOn: '2026-09-01', endsOn: '2026-09-01' });
  assert.equal(inverted.valid, false);
  assert.equal(inverted.issues.endsOn, 'End date must be after the start date.');

  const badYear = validateTermInput({ year: '202a', semester: '1st', startsOn: '', endsOn: '' });
  assert.equal(badYear.valid, false);
  assert.ok(badYear.issues.year);
});

test('validateProgramInput normalizes code, rejects duplicates, and allows editing same record', () => {
  const existing = [{ id: 1, code: 'BSIT', name: 'Information Technology', status: 'active' }];

  const dup = validateProgramInput({ id: null, code: ' bsit ', name: 'IT Program', status: 'active' }, existing);
  assert.equal(dup.valid, false);
  assert.equal(dup.issues.code, 'This program code already exists.');

  const selfEdit = validateProgramInput({ id: 1, code: 'bsit', name: 'BS Information Technology', status: 'active' }, existing);
  assert.equal(selfEdit.valid, true);
  assert.equal(selfEdit.value.code, 'BSIT');

  const shortCode = validateProgramInput({ id: null, code: 'A', name: 'Short', status: 'active' }, existing);
  assert.equal(shortCode.valid, false);
  assert.ok(shortCode.issues.code);
});

test('normalizePersonName builds full name from structured parts and avoids stale fallback', () => {
  assert.equal(
    normalizePersonName({ firstName: ' Juan ', middleName: 'R.', lastName: 'Dela Cruz', fallbackName: 'Old Name' }),
    'Juan R. Dela Cruz',
  );
  assert.equal(
    normalizePersonName({ firstName: '', middleName: '', lastName: '', fallbackName: ' Legacy Name ' }),
    'Legacy Name',
  );
});

test('resolveCoordinatorProgramCode falls back cleanly to option label prefix', () => {
  assert.equal(
    resolveCoordinatorProgramCode(2, [{ id: 2, code: 'BSCS' }], [{ id: 2, name: 'BSCS — Computer Science' }]),
    'BSCS',
  );
  assert.equal(
    resolveCoordinatorProgramCode(3, [], [{ id: 3, name: 'BSIT — Information Technology' }]),
    'BSIT',
  );
  assert.equal(resolveCoordinatorProgramCode('', [], []), '');
});
