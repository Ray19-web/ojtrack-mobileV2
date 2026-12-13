const INVALID_CERTIFICATE_MUTATION_MESSAGE = 'The certificate may have been issued, but its confirmation was invalid. Reopen Certificates before trying again.';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isDisplayableCertificateNumber(value) {
  return (typeof value === 'string' && value.trim().length > 0)
    || (typeof value === 'number' && Number.isFinite(value));
}

function parseCertificateMutationResponse({ data, error }) {
  if (error) throw new Error(error.message);
  if (!isRecord(data) || !isDisplayableCertificateNumber(data.certificate_no)) {
    throw new Error(INVALID_CERTIFICATE_MUTATION_MESSAGE);
  }
  return data;
}

module.exports = {
  INVALID_CERTIFICATE_MUTATION_MESSAGE,
  parseCertificateMutationResponse,
};
