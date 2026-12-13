const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_MONTHLY_REPORT_MUTATION_MESSAGE,
  parseMonthlyReportMutationResponse,
} = require('./monthlyReportMutationContract');

test('monthly report response validates displayed totals and preserves extra fields', () => {
  const data = {
    snapshot: { totals: { attendance_days: 18, credited_minutes: '7200', journal_days: 16 }, id: 45 },
    extra: true,
  };
  assert.strictEqual(parseMonthlyReportMutationResponse({ data, error: null }), data);
});

test('monthly report response preserves missing and nullable totals supported by display fallbacks', () => {
  for (const data of [
    { snapshot: {} },
    { snapshot: { totals: null } },
    { snapshot: { totals: { attendance_days: null, credited_minutes: undefined, journal_days: '0' } } },
  ]) {
    assert.strictEqual(parseMonthlyReportMutationResponse({ data, error: null }), data);
  }
});

test('monthly report response rejects missing snapshots and malformed totals', () => {
  for (const data of [
    null,
    [],
    {},
    { snapshot: null },
    { snapshot: [] },
    { snapshot: { totals: [] } },
    { snapshot: { totals: { attendance_days: 'many' } } },
    { snapshot: { totals: { credited_minutes: '' } } },
    { snapshot: { totals: { journal_days: Infinity } } },
    { snapshot: { totals: { attendance_days: true } } },
  ]) {
    assert.throws(
      () => parseMonthlyReportMutationResponse({ data, error: null }),
      { message: INVALID_MONTHLY_REPORT_MUTATION_MESSAGE },
    );
  }
});

test('monthly report response preserves RPC error behavior', () => {
  assert.throws(
    () => parseMonthlyReportMutationResponse({ data: null, error: { message: 'RPC failed' } }),
    { message: 'RPC failed' },
  );
});
