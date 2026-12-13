const INVALID_REQUIREMENT_REVIEW_MESSAGE = 'Official requirement review could not be completed. Please try again later.';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseRequirementReviewResponse({ data, error }) {
  if (error) throw new Error(error.message);

  const result = data == null ? {} : data;
  if (!isRecord(result)
    || (Object.prototype.hasOwnProperty.call(result, 'onboarding_complete')
      && result.onboarding_complete != null
      && typeof result.onboarding_complete !== 'boolean')) {
    throw new Error(INVALID_REQUIREMENT_REVIEW_MESSAGE);
  }

  return result;
}

module.exports = {
  INVALID_REQUIREMENT_REVIEW_MESSAGE,
  parseRequirementReviewResponse,
};
