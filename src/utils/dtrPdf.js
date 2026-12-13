import { base64ToUint8 } from './certificatePdfLib';

const { PDFDocument, StandardFonts, rgb } = require('pdf-lib/cjs/index.js');

function safeWinAnsi(text) {
  return String(text ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
}

function isPng(bytes) {
  return bytes && bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
}

function isJpeg(bytes) {
  return bytes && bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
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
      } catch {
        // ignore read error
      }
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
    } catch {
      // ignore fetch error
    }
    const converted = await convertViaWebCanvasToPngBytes(trimmed);
    if (converted && isPng(converted)) return converted;
  }

  return null;
}

async function embedLogo(pdfDoc, uri, readFileBase64) {
  const bytes = await resolveLogoBytes(uri, readFileBase64);
  if (!bytes || !bytes.length) return null;
  try {
    if (isPng(bytes)) return await pdfDoc.embedPng(bytes);
    if (isJpeg(bytes)) return await pdfDoc.embedJpg(bytes);
    try {
      return await pdfDoc.embedPng(bytes);
    } catch {
      return await pdfDoc.embedJpg(bytes);
    }
  } catch {
    return null;
  }
}

export function formatDtrTime(raw) {
  const s = String(raw || '').trim();
  if (!s || s === '—' || s === '-') return '—';
  if (/^\d{1,2}:\d{2}\s*(AM|PM)$/i.test(s)) return s.toUpperCase();
  const isoMatch = s.match(/T(\d{2}):(\d{2})/);
  if (isoMatch) {
    const dt = new Date(s);
    if (!Number.isNaN(dt.getTime())) {
      let h = dt.getHours();
      const min = String(dt.getMinutes()).padStart(2, '0');
      const ampm = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      return `${String(h).padStart(2, '0')}:${min} ${ampm}`;
    }
  }
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return s;
  let h = Number(m[1]);
  const min = m[2];
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${min} ${ampm}`;
}

function fmt12hPdf(raw) {
  const formatted = formatDtrTime(raw);
  return formatted === '—' ? '-' : formatted;
}

function fmtDay(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(iso || '');
  return `${m[2]}-${m[3]}-${m[1].slice(2)}`;
}

export function computeDtrPeriod(days) {
  const dates = (days || [])
    .map((d) => String(d.date || '').slice(0, 10))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  if (!dates.length) {
    const now = new Date();
    return `${months[now.getMonth()]} ${now.getFullYear()}`;
  }
  const fmtMY = (s) => `${months[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}`;
  const first = fmtMY(dates[0]);
  const last = fmtMY(dates[dates.length - 1]);
  return first === last ? first : `${first} - ${last}`;
}

export async function buildDtrPdfUint8(student, days, custom = {}, readFileBase64) {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const leftImg = await embedLogo(pdfDoc, custom.leftLogoUri || custom.left_logo_data || '', readFileBase64);
  const rightImg = await embedLogo(pdfDoc, custom.rightLogoUri || custom.right_logo_data || '', readFileBase64);

  const useTwoColumns = days.length > 12;
  const rowsPerPage = useTwoColumns ? 36 : 18;
  const chunks = [];
  for (let i = 0; i < days.length; i += rowsPerPage) {
    chunks.push(days.slice(i, i + rowsPerPage));
  }
  if (!chunks.length) chunks.push([]);

  const totalHours = days.reduce((sum, d) => sum + Number(d.hours || 0), 0);
  const orgName = safeWinAnsi(custom.organizationName || 'UNIVERSITY OF SCIENCE AND TECHNOLOGY OF SOUTHERN PHILIPPINES').trim();
  const municipality = safeWinAnsi(custom.municipality || 'USTP Jasaan Campus').trim();
  const orgAddress = safeWinAnsi(custom.organizationAddress || '').trim();
  const contactNumber = safeWinAnsi(custom.contactNumber || '').trim();
  const otherContacts = Array.isArray(custom.otherContacts)
    ? custom.otherContacts
      .map((c) => ({ label: safeWinAnsi(c?.label || '').trim(), value: safeWinAnsi(c?.value || '').trim() }))
      .filter((c) => c.value)
      .slice(0, 5)
    : [];
  const certText = safeWinAnsi(
    custom.certificationStatement
    || 'I certify that the above is a true and correct record of the hours of work performed.',
  ).trim();
  const signatoryName = safeWinAnsi(custom.signatoryName || student?.supervisor || '').trim();
  const signatoryRole = safeWinAnsi(custom.signatoryRole || 'Company Supervisor / Authorized Representative').trim();
  const period = computeDtrPeriod(days);

  const subHeaderLines = [];
  if (municipality) subHeaderLines.push(municipality);
  if (orgAddress && orgAddress.toLowerCase() !== municipality.toLowerCase()) subHeaderLines.push(orgAddress);
  if (contactNumber) subHeaderLines.push(`Contact: ${contactNumber}`);
  otherContacts.forEach((c) => {
    subHeaderLines.push(c.label ? `${c.label}: ${c.value}` : c.value);
  });

  const black = rgb(0, 0, 0);
  const muted = rgb(0.32, 0.36, 0.42);
  const borderGray = rgb(0.65, 0.68, 0.72);
  const headerFill = rgb(0.91, 0.94, 0.97);
  const pageWidth = 595;
  const pageHeight = 842;

  chunks.forEach((rows, pageIndex) => {
    const page = pdfDoc.addPage([pageWidth, pageHeight]);

    const drawText = (x, y, text, size = 9, bold = false, color = black) => {
      const f = bold ? fontBold : fontRegular;
      page.drawText(safeWinAnsi(text), { x, y, size, font: f, color });
    };

    const drawCentered = (cx, cw, y, text, size = 8, bold = false, color = black) => {
      const f = bold ? fontBold : fontRegular;
      const clean = safeWinAnsi(text);
      const w = f.widthOfTextAtSize(clean, size);
      page.drawText(clean, { x: cx + Math.max(0, (cw - w) / 2), y, size, font: f, color });
    };

    const drawLine = (x1, y1, x2, y2, thickness = 0.5) => {
      page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness, color: borderGray });
    };

    const drawLogoBox = (img, boxX, boxY, boxSize) => {
      if (!img) return;
      const scale = Math.min(boxSize / img.width, boxSize / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      page.drawImage(img, {
        x: boxX + (boxSize - w) / 2,
        y: boxY + (boxSize - h) / 2,
        width: w,
        height: h,
      });
    };

    // Left and Right Logos
    drawLogoBox(leftImg, 36, 756, 54);
    drawLogoBox(rightImg, 505, 756, 54);

    // Header text centered between logos
    const hasLogos = Boolean(leftImg || rightImg);
    const hdrX = hasLogos ? 98 : 36;
    const hdrW = hasLogos ? 399 : 523;
    let y = 798;
    const orgSize = orgName.length > 52 ? 8.5 : 9.5;
    drawCentered(hdrX, hdrW, y, orgName, orgSize, true, black);
    y -= 12;
    subHeaderLines.slice(0, 5).forEach((ln) => {
      drawCentered(hdrX, hdrW, y, ln, 7.5, false, muted);
      y -= 10;
    });

    y = Math.min(y - 6, 744);
    drawCentered(36, 523, y, 'DAILY TIME RECORD', 11.5, true, black);
    y -= 18;
    drawCentered(36, 523, y, String(student?.name || 'Student').toUpperCase(), 10, true, black);
    y -= 11;
    drawCentered(36, 523, y, '(Name of OJT Trainee)', 7.5, false, muted);
    y -= 13;
    drawCentered(36, 523, y, `Host Company: ${student?.company || 'Unassigned'}`, 8.5, false, black);
    y -= 16;
    if (period) drawText(36, y, `For the period of ${period}`, 8.5, true, black);
    y -= 6;
    drawLine(36, y, 559, y, 0.7);

    const tableTopY = Math.min(y - 12, 664);

    const drawGridTable = (x, topY, tableRows, compact) => {
      const wDay = compact ? 52 : 95;
      const wTime = compact ? 38 : 78;
      const wHrs = compact ? 42 : 116;
      const totalW = wDay + wTime * 4 + wHrs;
      const hdrH = 28;
      const rowH = 18;

      page.drawRectangle({ x, y: topY - hdrH, width: totalW, height: hdrH, color: headerFill });
      drawLine(x, topY, x + totalW, topY, 0.6);
      drawLine(x, topY - hdrH / 2, x + totalW - wHrs, topY - hdrH / 2, 0.5);
      drawLine(x, topY - hdrH, x + totalW, topY - hdrH, 0.6);

      const xAm = x + wDay;
      const xPm = xAm + wTime * 2;
      const xHrs = xPm + wTime * 2;
      drawCentered(x, wDay, topY - 17, 'Day', 7.5, true);
      drawCentered(xAm, wTime * 2, topY - 10, 'A.M.', 7.5, true);
      drawCentered(xPm, wTime * 2, topY - 10, 'P.M.', 7.5, true);
      drawCentered(xAm, wTime, topY - 24, 'IN', 6.5, true);
      drawCentered(xAm + wTime, wTime, topY - 24, 'OUT', 6.5, true);
      drawCentered(xPm, wTime, topY - 24, 'IN', 6.5, true);
      drawCentered(xPm + wTime, wTime, topY - 24, 'OUT', 6.5, true);
      drawCentered(xHrs, wHrs, topY - 17, 'Hours', 7.5, true);

      const bodyBottom = topY - hdrH - tableRows.length * rowH;
      for (const vx of [x, xAm, xPm, xHrs, x + totalW]) {
        drawLine(vx, topY, vx, bodyBottom, 0.5);
      }
      for (const vx of [xAm + wTime, xPm + wTime]) {
        drawLine(vx, topY - hdrH / 2, vx, bodyBottom, 0.4);
      }

      tableRows.forEach((d, idx) => {
        const ry = topY - hdrH - idx * rowH;
        const textY = ry - 12;
        drawCentered(x, wDay, textY, fmtDay(d.date), 7);
        drawCentered(xAm, wTime, textY, fmt12hPdf(d.amIn), 6.5);
        drawCentered(xAm + wTime, wTime, textY, fmt12hPdf(d.amOut), 6.5);
        drawCentered(xPm, wTime, textY, fmt12hPdf(d.pmIn), 6.5);
        drawCentered(xPm + wTime, wTime, textY, fmt12hPdf(d.pmOut), 6.5);
        drawCentered(xHrs, wHrs, textY, Number(d.hours || 0).toFixed(2), 7);
        drawLine(x, ry - rowH, x + totalW, ry - rowH, 0.4);
      });
      return bodyBottom;
    };

    let lowestY = tableTopY;
    if (useTwoColumns) {
      const leftRows = rows.slice(0, 18);
      const rightRows = rows.slice(18, 36);
      const y1 = drawGridTable(36, tableTopY, leftRows, true);
      const y2 = rightRows.length ? drawGridTable(303, tableTopY, rightRows, true) : y1;
      lowestY = Math.min(y1, y2);
    } else {
      lowestY = drawGridTable(36, tableTopY, rows, false);
    }

    if (pageIndex === chunks.length - 1) {
      const sigY = Math.min(lowestY - 26, 130);
      drawText(36, sigY + 34, `Total Rendered Hours: ${totalHours.toFixed(2)} hrs`, 8.5, true);
      drawCentered(36, 523, sigY + 18, certText.slice(0, 115), 7.5, false, muted);
      drawLine(36, sigY - 8, 240, sigY - 8, 0.6);
      drawCentered(36, 204, sigY - 20, String(student?.name || 'Trainee').toUpperCase(), 7.5, true);
      drawCentered(36, 204, sigY - 30, 'Trainee Signature', 7, false, muted);
      drawLine(340, sigY - 8, 559, sigY - 8, 0.6);
      if (signatoryName) {
        drawCentered(340, 219, sigY - 20, signatoryName.toUpperCase(), 7.5, true);
        drawCentered(340, 219, sigY - 30, signatoryRole, 7, false, muted);
      } else {
        drawCentered(340, 219, sigY - 20, signatoryRole, 7.5, false, muted);
      }
    }

    drawText(495, 24, `Page ${pageIndex + 1} of ${chunks.length}`, 7.5, false, muted);
  });

  return pdfDoc.save();
}
