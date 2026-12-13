const assert = require('node:assert/strict');
const test = require('node:test');
const {
  resolveSignInEmail,
  studentAuthEmail,
  validateLoginIdentifier,
} = require('./loginIdentifier');

test('resolveSignInEmail trims and lowercases email identifiers', () => {
  assert.equal(resolveSignInEmail('  Admin@School.edu.ph '), 'admin@school.edu.ph');
  assert.equal(resolveSignInEmail('Coordinator.OJT@ustp.edu.ph'), 'coordinator.ojt@ustp.edu.ph');
});

test('resolveSignInEmail maps student IDs via studentAuthEmail preserving exact ASCII characters', () => {
  assert.equal(resolveSignInEmail(' 2022-01234 '), studentAuthEmail('2022-01234'));
  assert.equal(resolveSignInEmail('Abc-01'), '4162632d3031@students.ojtrack.invalid');
  assert.notEqual(resolveSignInEmail('Abc-01'), resolveSignInEmail('abc-01'));
});

test('validateLoginIdentifier and resolveSignInEmail reject empty, malformed email, and invalid student ID values', () => {
  for (const blank of ['', '   ', null, undefined]) {
    assert.equal(validateLoginIdentifier(blank), 'Enter your student ID or email address.');
    assert.throws(() => resolveSignInEmail(blank), { message: 'Enter your student ID or email address.' });
  }

  for (const badEmail of ['user@', '@domain.com', 'a b@c.com', 'user@domain']) {
    assert.equal(validateLoginIdentifier(badEmail), 'Enter a valid email address.');
    assert.throws(() => resolveSignInEmail(badEmail), { message: 'Enter a valid email address.' });
  }

  for (const badId of ['2022 01234', '2022_01234', 'a'.repeat(31), 'user!123']) {
    assert.equal(validateLoginIdentifier(badId), 'Enter a valid student ID or email address.');
    assert.throws(() => resolveSignInEmail(badId), { message: 'Enter a valid student ID or email address.' });
  }
});

test('studentAuthEmail rejects invalid student IDs directly', () => {
  assert.throws(() => studentAuthEmail('bad id'), {
    message: 'Use your exact student ID (letters, digits and hyphens).',
  });
});
