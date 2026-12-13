const INVALID_MONTHLY_REPORT_MUTATION_MESSAGE = 'The snapshot may have been submitted, but its confirmation was invalid. Reopen Compilations before trying again.';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isOptionalNumericScalar(value) {
  if (value == null) return true;
  if (typeof value === 'number') return Number.isFinite(value);
  return typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value));
}

function parseMonthlyReportMutationResponse({ data, error }) {
  if (error) throw new Error(error.message);

  const snapshot = data?.snapshot;
  const totals = snapshot?.totals;
  if (!isRecord(data)
    || !isRecord(snapshot)
    || (totals != null && (!isRecord(totals)
      || !isOptionalNumericScalar(totals.attendance_days)
      || !isOptionalNumericScalar(totals.credited_minutes)
      || !isOptionalNumericScalar(totals.journal_days)))) {
    throw new Error(INVALID_MONTHLY_REPORT_MUTATION_MESSAGE);
  }

  return data;
}

module.exports = {
  INVALID_MONTHLY_REPORT_MUTATION_MESSAGE,
  parseMonthlyReportMutationResponse,
};
