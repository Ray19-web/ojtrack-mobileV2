const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PROGRAM_CODE_RE = /^[A-Z0-9][A-Z0-9 -]{0,19}$/;
const COORDINATOR_ID_RE = /^[A-Za-z0-9][A-Za-z0-9-]{0,29}$/;

function isValidIsoDate(value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!ISO_DATE_RE.test(trimmed)) return false;
  const [year, month, day] = trimmed.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function validateTermInput({ year, semester, startsOn, endsOn }) {
  const issues = {};
  const yearText = String(year ?? '').trim();
  const parsedYear = Number(yearText);
  if (!yearText || !Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2098) {
    issues.year = 'Enter a year between 2000 and 2098.';
  }
  const cleanSemester = ['1st', '2nd', 'summer'].includes(semester) ? semester : '1st';
  const cleanStart = typeof startsOn === 'string' ? startsOn.trim() : '';
  const cleanEnd = typeof endsOn === 'string' ? endsOn.trim() : '';
  if (cleanStart && !isValidIsoDate(cleanStart)) {
    issues.startsOn = 'Enter a valid date (YYYY-MM-DD).';
  }
  if (cleanEnd && !isValidIsoDate(cleanEnd)) {
    issues.endsOn = 'Enter a valid date (YYYY-MM-DD).';
  }
  if (!issues.startsOn && !issues.endsOn && cleanStart && cleanEnd && cleanEnd <= cleanStart) {
    issues.endsOn = 'End date must be after the start date.';
  }
  return {
    issues,
    valid: Object.keys(issues).length === 0,
    value: {
      yearStart: parsedYear,
      semester: cleanSemester,
      startsOn: cleanStart,
      endsOn: cleanEnd,
    },
  };
}

function validateProgramInput({ id = null, code, name, status = 'active' }, existingPrograms = []) {
  const issues = {};
  const cleanCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanStatus = status === 'inactive' ? 'inactive' : 'active';

  if (!cleanCode) {
    issues.code = 'Program code is required.';
  } else if (cleanCode.length < 2 || !PROGRAM_CODE_RE.test(cleanCode)) {
    issues.code = 'Use 2–20 letters, numbers, spaces, or hyphens.';
  } else if (
    Array.isArray(existingPrograms) &&
    existingPrograms.some(
      (program) =>
        Number(program.id) !== Number(id) &&
        typeof program.code === 'string' &&
        program.code.trim().toUpperCase() === cleanCode,
    )
  ) {
    issues.code = 'This program code already exists.';
  }

  if (!cleanName) {
    issues.name = 'Program name is required.';
  } else if (cleanName.length < 3 || cleanName.length > 120) {
    issues.name = 'Program name must be 3 to 120 characters.';
  }

  return {
    issues,
    valid: Object.keys(issues).length === 0,
    value: {
      id: id || null,
      code: cleanCode,
      name: cleanName,
      status: cleanStatus,
    },
  };
}

function normalizePersonName({ firstName = '', middleName = '', lastName = '', fallbackName = '' }) {
  const parts = [firstName, middleName, lastName]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean);
  if (parts.length) return parts.join(' ');
  return typeof fallbackName === 'string' ? fallbackName.trim() : '';
}

function resolveCoordinatorProgramCode(programId, programs = [], optionPrograms = []) {
  const numericId = Number(programId);
  if (!numericId) return '';
  const fromOverview = Array.isArray(programs)
    ? programs.find((item) => Number(item.id) === numericId)?.code
    : '';
  if (typeof fromOverview === 'string' && fromOverview.trim()) {
    return fromOverview.trim();
  }
  const fromOption = Array.isArray(optionPrograms)
    ? optionPrograms.find((item) => Number(item.id) === numericId)?.name
    : '';
  if (typeof fromOption === 'string' && fromOption.trim()) {
    return fromOption.split(' — ')[0].split(' - ')[0].trim();
  }
  return '';
}

module.exports = {
  COORDINATOR_ID_RE,
  isValidIsoDate,
  normalizePersonName,
  resolveCoordinatorProgramCode,
  validateProgramInput,
  validateTermInput,
};
