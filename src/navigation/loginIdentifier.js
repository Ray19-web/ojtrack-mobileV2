const STUDENT_ID_PATTERN = /^[A-Za-z0-9-]{1,30}$/;
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

function studentAuthEmail(studentId) {
  if (typeof studentId !== 'string' || !STUDENT_ID_PATTERN.test(studentId)) {
    throw new Error('Use your exact student ID (letters, digits and hyphens).');
  }
  const encoded = Array.from(studentId).map((char) => char.charCodeAt(0).toString(16).padStart(2, '0')).join('');
  return `${encoded}@students.ojtrack.invalid`;
}

function validateLoginIdentifier(rawIdentifier) {
  const value = typeof rawIdentifier === 'string' ? rawIdentifier.trim() : '';
  if (!value) return 'Enter your student ID or email address.';
  if (value.includes('@')) {
    return EMAIL_PATTERN.test(value) ? '' : 'Enter a valid email address.';
  }
  return STUDENT_ID_PATTERN.test(value) ? '' : 'Enter a valid student ID or email address.';
}

function resolveSignInEmail(rawIdentifier) {
  const value = typeof rawIdentifier === 'string' ? rawIdentifier.trim() : '';
  const validationError = validateLoginIdentifier(value);
  if (validationError) throw new Error(validationError);
  return value.includes('@') ? value.toLowerCase() : studentAuthEmail(value);
}

module.exports = {
  EMAIL_PATTERN,
  STUDENT_ID_PATTERN,
  resolveSignInEmail,
  studentAuthEmail,
  validateLoginIdentifier,
};
