const assert = require('node:assert/strict');
const test = require('node:test');
const {
  INVALID_FILE_DOWNLOAD_MESSAGE,
  parseFileDownloadResponse,
} = require('./fileDownloadContract');

test('file download response accepts a URL and preserves extra fields', () => {
  const data = { url: 'https://files.example.test/signed-file', filename: 'report.pdf' };
  assert.strictEqual(parseFileDownloadResponse(data), data);
});

test('file download response rejects missing or malformed URLs', () => {
  for (const data of [
    null,
    [],
    {},
    { url: null },
    { url: 12 },
    { url: '' },
    { url: '   ' },
  ]) {
    assert.throws(
      () => parseFileDownloadResponse(data),
      { message: INVALID_FILE_DOWNLOAD_MESSAGE },
    );
  }
});
