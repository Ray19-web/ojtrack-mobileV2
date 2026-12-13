const { PDFDocument, StandardFonts, rgb } = require('pdf-lib/cjs/index.js');

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function uint8ToBase64(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const n = (a << 16) | (b << 8) | c;
    out +=
      B64_CHARS[(n >> 18) & 63] +
      B64_CHARS[(n >> 12) & 63] +
      (i + 1 < bytes.length ? B64_CHARS[(n >> 6) & 63] : '=') +
      (i + 2 < bytes.length ? B64_CHARS[n & 63] : '=');
  }
  return out;
}

export function base64ToUint8(b64) {
  let clean = String(b64 ?? '').trim();
  while (/^data:[^;]+;base64,/i.test(clean)) {
    clean = clean.replace(/^data:[^;]+;base64,/i, '');
  }
  clean = clean.replace(/\s+/g, '');
  if (!clean) return new Uint8Array(0);

  const lookup = new Uint8Array(256);
  lookup.fill(255);
  for (let i = 0; i < B64_CHARS.length; i += 1) {
    lookup[B64_CHARS.charCodeAt(i)] = i;
  }

  let pad = 0;
  if (clean.endsWith('==')) pad = 2;
  else if (clean.endsWith('=')) pad = 1;

  const byteLen = Math.max(0, Math.floor((clean.length * 3) / 4) - pad);
  const out = new Uint8Array(byteLen);
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = lookup[clean.charCodeAt(i)] & 63;
    const b = lookup[clean.charCodeAt(i + 1)] & 63;
    const c = i + 2 < clean.length && clean[i + 2] !== '=' ? lookup[clean.charCodeAt(i + 2)] & 63 : 0;
    const d = i + 3 < clean.length && clean[i + 3] !== '=' ? lookup[clean.charCodeAt(i + 3)] & 63 : 0;
    if (p < byteLen) out[p++] = (a << 2) | (b >> 4);
    if (p < byteLen) out[p++] = ((b & 15) << 4) | (c >> 2);
    if (p < byteLen) out[p++] = ((c & 3) << 6) | d;
  }
  return out;
}

function isPng(bytes) {
  return bytes && bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
}

function isJpeg(bytes) {
  return bytes && bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function safeWinAnsi(text) {
  return String(text ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
}

function formatIssuedDate(raw) {
  if (!raw) return 'Preview - Not Issued';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: '2-digit' });
}

async function convertViaWebCanvasToPngBytes(uri) {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const maxDim = 420;
          const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const w = Math.max(1, Math.round((img.naturalWidth || 200) * scale));
          const h = Math.max(1, Math.round((img.naturalHeight || 200) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const pngDataUrl = canvas.toDataURL('image/png');
          resolve(base64ToUint8(pngDataUrl));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = uri;
    } catch {
      resolve(null);
    }
  });
}

async function resolveLogoBytes(uri, readFileBase64) {
  if (!uri || typeof uri !== 'string') return null;
  const trimmed = uri.trim();
  if (!trimmed) return null;

  if (/^data:/i.test(trimmed)) {
    const bytes = base64ToUint8(trimmed);
    if (isPng(bytes) || isJpeg(bytes)) return bytes;
    const converted = await convertViaWebCanvasToPngBytes(trimmed);
    if (converted && isPng(converted)) return converted;
    return bytes.length ? bytes : null;
  }

  if (/^(file|content):\/\//i.test(trimmed)) {
    if (typeof readFileBase64 === 'function') {
      try {
        const b64 = await readFileBase64(trimmed);
        if (b64) {
          const bytes = base64ToUint8(b64);
          if (bytes.length) return bytes;
        }
      } catch {}
    }
    return null;
  }

  if (/^(https?|blob):/i.test(trimmed)) {
    try {
      const res = await fetch(trimmed);
      if (res.ok) {
        const buf = await res.arrayBuffer();
        const bytes = new Uint8Array(buf);
        if (isPng(bytes) || isJpeg(bytes)) return bytes;
      }
    } catch {}
    const converted = await convertViaWebCanvasToPngBytes(trimmed);
    if (converted && isPng(converted)) return converted;
  }

  return null;
}

async function embedLogo(pdfDoc, uri, readFileBase64) {
  const bytes = await resolveLogoBytes(uri, readFileBase64);
  if (!bytes || !bytes.length) return null;
  if (isPng(bytes)) {
    try {
      return await pdfDoc.embedPng(bytes);
    } catch {}
  }
  if (isJpeg(bytes)) {
    try {
      return await pdfDoc.embedJpg(bytes);
    } catch {}
  }
  try {
    return await pdfDoc.embedPng(bytes);
  } catch {}
  try {
    return await pdfDoc.embedJpg(bytes);
  } catch {}
  return null;
}

function wrapTextToWidth(text, font, size, maxWidth) {
  const words = safeWinAnsi(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function buildCustomCertificatePdfBytes({
  cert = {},
  sName = 'STUDENT TRAINEE',
  cName = 'HOST TRAINING ESTABLISHMENT',
  cTitle = 'CERTIFICATE OF COMPLETION',
  cBody = '',
  tpl = {},
  readFileBase64 = null,
}) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([842, 595]); // A4 Landscape

  const fontRegular = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  const navy = rgb(0.06, 0.17, 0.37);
  const ink = rgb(0.08, 0.1, 0.14);
  const muted = rgb(0.36, 0.4, 0.46);
  const ruleColor = rgb(0.45, 0.49, 0.54);

  // Double navy border
  page.drawRectangle({
    x: 24,
    y: 24,
    width: 794,
    height: 547,
    borderColor: navy,
    borderWidth: 2.5,
  });
  page.drawRectangle({
    x: 31,
    y: 31,
    width: 780,
    height: 533,
    borderColor: navy,
    borderWidth: 0.9,
  });

  // Left & Right logos (76x76 box, aspect-ratio preserved)
  const [leftImg, rightImg] = await Promise.all([
    embedLogo(pdfDoc, tpl.leftLogo, readFileBase64),
    embedLogo(pdfDoc, tpl.rightLogo, readFileBase64),
  ]);

  const logoBox = 76;
  const logoTopY = 456;
  if (leftImg) {
    const dims = leftImg.scaleToFit(logoBox, logoBox);
    page.drawImage(leftImg, {
      x: 72 + (logoBox - dims.width) / 2,
      y: logoTopY + (logoBox - dims.height) / 2,
      width: dims.width,
      height: dims.height,
    });
  }
  if (rightImg) {
    const dims = rightImg.scaleToFit(logoBox, logoBox);
    page.drawImage(rightImg, {
      x: 694 + (logoBox - dims.width) / 2,
      y: logoTopY + (logoBox - dims.height) / 2,
      width: dims.width,
      height: dims.height,
    });
  }

  const drawCentered = (text, y, font, size, color = ink, centerX = 421) => {
    const safe = safeWinAnsi(text);
    if (!safe.trim()) return;
    const w = font.widthOfTextAtSize(safe, size);
    page.drawText(safe, { x: centerX - w / 2, y, font, size, color });
  };

  // Header block
  let headerY = 516;
  drawCentered('Republic of the Philippines', headerY, fontBold, 11, ink);
  headerY -= 17;

  const orgLines = wrapTextToWidth(String(cName || '').toUpperCase(), fontBold, 13, 500);
  for (const ln of orgLines.slice(0, 2)) {
    drawCentered(ln, headerY, fontBold, 13, navy);
    headerY -= 15;
  }

  if (tpl.address) {
    drawCentered(tpl.address, headerY, fontRegular, 10, muted);
    headerY -= 13;
  }
  if (tpl.phone) {
    drawCentered(`Cellphone Number: ${tpl.phone}`, headerY, fontRegular, 9.5, muted);
    headerY -= 13;
  }
  if (tpl.email) {
    drawCentered(`Email: ${tpl.email}`, headerY, fontRegular, 9.5, muted);
  }

  // Title & Certificate No.
  drawCentered(String(cTitle || 'CERTIFICATE OF COMPLETION').toUpperCase(), 406, fontBold, 24, navy);
  if (cert.certificate_no) {
    drawCentered(`Certificate No. ${cert.certificate_no}`, 386, fontRegular, 10, muted);
  }
  drawCentered('THIS CERTIFIES THAT', 360, fontRegular, 10.5, muted);

  // Student Name & Underline
  const studentDisplay = String(sName || 'STUDENT TRAINEE').toUpperCase();
  const studentSize = fontBold.widthOfTextAtSize(safeWinAnsi(studentDisplay), 21) > 460 ? 17 : 21;
  drawCentered(studentDisplay, 323, fontBold, studentSize, ink);
  page.drawLine({
    start: { x: 210, y: 313 },
    end: { x: 632, y: 313 },
    thickness: 0.9,
    color: ruleColor,
  });

  // Body Text (word-wrapped cleanly)
  const bodyLines = wrapTextToWidth(cBody, fontRegular, 12, 620);
  let bodyY = 282;
  for (const ln of bodyLines.slice(0, 5)) {
    drawCentered(ln, bodyY, fontRegular, 12, ink);
    bodyY -= 17;
  }

  // Footer recognition text
  const footerLine =
    tpl.footerText ||
    'In recognition of dedication, commitment, and performance during the On-the-Job Training program.';
  const footerLines = wrapTextToWidth(footerLine, fontItalic, 10.5, 620);
  let footerY = Math.min(bodyY - 12, 208);
  for (const ln of footerLines.slice(0, 2)) {
    drawCentered(ln, footerY, fontItalic, 10.5, muted);
    footerY -= 14;
  }

  // Signatures
  const sigDisplay = [tpl.signatory || 'Training Supervisor', tpl.nameExt].filter(Boolean).join(', ');
  const sigTitle = tpl.signatoryTitle || 'Training Supervisor';
  const issueDate = formatIssuedDate(cert.issued_at);

  page.drawLine({ start: { x: 115, y: 140 }, end: { x: 325, y: 140 }, thickness: 0.9, color: ruleColor });
  drawCentered(sigDisplay, 146, fontBold, 11, ink, 220);
  drawCentered(sigTitle, 125, fontRegular, 9.5, muted, 220);

  page.drawLine({ start: { x: 517, y: 140 }, end: { x: 727, y: 140 }, thickness: 0.9, color: ruleColor });
  drawCentered(issueDate, 146, fontBold, 11, ink, 622);
  drawCentered('Date Issued', 125, fontRegular, 9.5, muted, 622);

  const pdfBytes = await pdfDoc.save();
  return {
    bytes: pdfBytes,
    leftLogoEmbedded: Boolean(leftImg),
    rightLogoEmbedded: Boolean(rightImg),
  };
}
