const INVALID_FILE_DOWNLOAD_MESSAGE = 'The requested file could not be opened. Please try again later.';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseFileDownloadResponse(data) {
  if (!isRecord(data) || typeof data.url !== 'string' || data.url.trim() === '') {
    throw new Error(INVALID_FILE_DOWNLOAD_MESSAGE);
  }
  return data;
}

module.exports = {
  INVALID_FILE_DOWNLOAD_MESSAGE,
  parseFileDownloadResponse,
};
