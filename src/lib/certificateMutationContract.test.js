const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_CERTIFICATE_MUTATION_MESSAGE,
  parseCertificateMutationResponse,
} = require('./certificateMutationContract');

test('certificate issuance response accepts a displayable number and preserves extra fields', () => {
  const data = { certificate_no: 'OJ-2026-001', issued_at: '2026-12-02T00:00:00Z', extra: true };
  assert.strictEqual(parseCertificateMutationResponse({ data, error: null }), data);
});

test('certificate issuance response accepts a finite numeric display value', () => {
  const data = { certificate_no: 2026001 };
  assert.strictEqual(parseCertificateMutationResponse({ data, error: null }), data);
});

test('certificate issuance response rejects missing or non-displayable certificate numbers', () => {
  for (const data of [
    null,
    [],
    {},
    { certificate_no: null },
    { certificate_no: '' },
    { certificate_no: '   ' },
    { certificate_no: {} },
    { certificate_no: true },
    { certificate_no: Infinity },
    { certificate_no: NaN },
  ]) {
    assert.throws(
      () => parseCertificateMutationResponse({ data, error: null }),
      { message: INVALID_CERTIFICATE_MUTATION_MESSAGE },
    );
  }
});

test('certificate issuance response preserves RPC error behavior', () => {
  assert.throws(
    () => parseCertificateMutationResponse({ data: null, error: { message: 'RPC failed' } }),
    { message: 'RPC failed' },
  );
});
