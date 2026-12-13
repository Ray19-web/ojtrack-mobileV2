const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_REQUIREMENT_REVIEW_MESSAGE,
  parseRequirementReviewResponse,
} = require('./requirementMutationContract');

test('requirement review response accepts the consumed onboarding flag and preserves extra fields', () => {
  const data = { onboarding_complete: true, review_id: 12, extra: true };
  assert.strictEqual(parseRequirementReviewResponse({ data, error: null }), data);
});

test('requirement review response preserves missing and nullable onboarding flags', () => {
  for (const data of [{}, { onboarding_complete: false }, { onboarding_complete: null }, null]) {
    const result = parseRequirementReviewResponse({ data, error: null });
    assert.equal(result.onboarding_complete || false, false);
  }
});

test('requirement review response rejects malformed results and onboarding flags', () => {
  for (const data of [
    [],
    'approved',
    1,
    { onboarding_complete: 'false' },
    { onboarding_complete: 0 },
    { onboarding_complete: {} },
  ]) {
    assert.throws(
      () => parseRequirementReviewResponse({ data, error: null }),
      { message: INVALID_REQUIREMENT_REVIEW_MESSAGE },
    );
  }
});

test('requirement review response preserves RPC error behavior', () => {
  assert.throws(
    () => parseRequirementReviewResponse({ data: null, error: { message: 'RPC failed' } }),
    { message: 'RPC failed' },
  );
});
