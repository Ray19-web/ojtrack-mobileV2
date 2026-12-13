import { PDFDocument, StandardFonts, rgb } from 'pdf-lib/cjs/index.js';
import { formatDtrTime } from './dtrPdf';

function safeText(value) {
  return String(value ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
}

function monthLabel(month) {
  const [year, rawMonth] = String(month).split('-');
  const date = new Date(Number(year), Number(rawMonth) - 1, 1);
  return Number.isNaN(date.getTime()) ? month : date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function formatDay(value) {
  const match = String(value || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[2]}-${match[3]}-${match[1].slice(2)}` : String(value || '-');
}

function formatTime(value) {
  const formatted = formatDtrTime(value);
  return formatted === '—' ? '-' : formatted;
}

function wrap(text, maxChars = 92) {
  const words = safeText(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  words.forEach((word) => {
    if ((current + (current ? ' ' : '') + word).length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current += `${current ? ' ' : ''}${word}`;
    }
  });
  if (current) lines.push(current);
  return lines.length ? lines : ['-'];
}

export async function buildMonthlyCompilationPdfBytes({ month, student, profile, attendance = [], journals = [], includeAttendance = true, includeJournal = true }) {
  const pdfDoc = await PDFDocument.create();
  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pageWidth = 595;
  const pageHeight = 842;
  const navy = rgb(0.06, 0.23, 0.47);
  const text = rgb(0.08, 0.15, 0.26);
  const muted = rgb(0.38, 0.44, 0.53);
  const border = rgb(0.70, 0.75, 0.81);
  const pale = rgb(0.93, 0.96, 0.99);
  const monthText = monthLabel(month);
  const name = profile?.full_name || profile?.name || student?.name || student?.full_name || 'Student';
  const studentNo = profile?.student_id_no || student?.student_id_no || '—';
  const program = profile?.program_code || profile?.program_name || student?.program || '—';
  const company = profile?.company_name || student?.company || '—';
  const rows = (attendance || []).filter((row) => String(row.date || '').slice(0, 7) === month);
  const entries = (journals || []).filter((row) => String(row.entry_date || '').slice(0, 7) === month);
  let page;
  let y;

  const drawCentered = (targetPage, x, width, baseline, value, size = 8, font = regular, color = text) => {
    const clean = safeText(value);
    const measured = font.widthOfTextAtSize(clean, size);
    targetPage.drawText(clean, { x: x + Math.max(0, (width - measured) / 2), y: baseline, size, font, color });
  };

  const drawDtrTable = (targetPage, x, topY, tableRows, compact = false) => {
    const wDay = compact ? 52 : 58;
    const wTime = compact ? 39 : 52;
    const wHours = compact ? 47 : 58;
    const totalW = wDay + wTime * 4 + wHours;
    const headerH = 28;
    const rowH = 18;
    const xAm = x + wDay;
    const xPm = xAm + wTime * 2;
    const xHours = xPm + wTime * 2;
    const fill = rgb(0.91, 0.94, 0.97);
    const line = (x1, y1, x2, y2, thickness = 0.5) => targetPage.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness, color: border });

    targetPage.drawRectangle({ x, y: topY - headerH, width: totalW, height: headerH, color: fill });
    line(x, topY, x + totalW, topY);
    line(x, topY - headerH / 2, xHours, topY - headerH / 2, 0.45);
    line(x, topY - headerH, x + totalW, topY - headerH);
    drawCentered(targetPage, x, wDay, topY - 17, 'Day', 7, bold);
    drawCentered(targetPage, xAm, wTime * 2, topY - 10, 'A.M.', 7, bold);
    drawCentered(targetPage, xPm, wTime * 2, topY - 10, 'P.M.', 7, bold);
    drawCentered(targetPage, xAm, wTime, topY - 24, 'IN', 6, bold);
    drawCentered(targetPage, xAm + wTime, wTime, topY - 24, 'OUT', 6, bold);
    drawCentered(targetPage, xPm, wTime, topY - 24, 'IN', 6, bold);
    drawCentered(targetPage, xPm + wTime, wTime, topY - 24, 'OUT', 6, bold);
    drawCentered(targetPage, xHours, wHours, topY - 17, 'Hours', 7, bold);

    const bodyBottom = topY - headerH - tableRows.length * rowH;
    [x, xAm, xPm, xHours, x + totalW].forEach((vx) => line(vx, topY, vx, bodyBottom));
    [xAm + wTime, xPm + wTime].forEach((vx) => line(vx, topY - headerH / 2, vx, bodyBottom, 0.4));
    tableRows.forEach((row, index) => {
      const rowTop = topY - headerH - index * rowH;
      const baseline = rowTop - 12;
      drawCentered(targetPage, x, wDay, baseline, formatDay(row.date), 6.5);
      drawCentered(targetPage, xAm, wTime, baseline, formatTime(row.morning_in || row.amIn), 5.5);
      drawCentered(targetPage, xAm + wTime, wTime, baseline, formatTime(row.morning_out || row.amOut), 5.5);
      drawCentered(targetPage, xPm, wTime, baseline, formatTime(row.afternoon_in || row.pmIn), 5.5);
      drawCentered(targetPage, xPm + wTime, wTime, baseline, formatTime(row.afternoon_out || row.pmOut), 5.5);
      drawCentered(targetPage, xHours, wHours, baseline, Number(row.hours_rendered ?? row.hours ?? 0).toFixed(2), 6.5);
      line(x, rowTop - rowH, x + totalW, rowTop - rowH, 0.35);
    });
    return { bottom: bodyBottom, width: totalW };
  };

  const addAttendancePages = () => {
    const chunks = [];
    for (let index = 0; index < rows.length; index += 36) chunks.push(rows.slice(index, index + 36));
    if (!chunks.length) chunks.push([]);
    chunks.forEach((chunk, pageIndex) => {
      const dtrPage = pdfDoc.addPage([842, 595]);
      dtrPage.drawText('UNIVERSITY OF SCIENCE AND TECHNOLOGY OF SOUTHERN PHILIPPINES', { x: 46, y: 548, size: 9, font: bold, color: navy });
      dtrPage.drawText('OJTRACK · MONTHLY ATTENDANCE DTR', { x: 46, y: 534, size: 8, font: regular, color: muted });
      drawCentered(dtrPage, 46, 750, 510, 'DAILY TIME RECORD', 12, bold, text);
      drawCentered(dtrPage, 46, 750, 494, String(name).toUpperCase(), 9, bold, text);
      drawCentered(dtrPage, 46, 750, 482, `For the period of ${monthText} · Host Company: ${company}`, 8, regular, muted);
      dtrPage.drawLine({ start: { x: 46, y: 468 }, end: { x: 796, y: 468 }, thickness: 0.8, color: navy });

      const leftRows = chunk.slice(0, 18);
      const rightRows = chunk.slice(18, 36);
      const left = drawDtrTable(dtrPage, 46, 448, leftRows, true);
      const right = drawDtrTable(dtrPage, 420, 448, rightRows, true);
      const totalMinutes = rows.reduce((sum, row) => sum + Number(row.credited_minutes || 0), 0);
      const totalHours = rows.reduce((sum, row) => sum + Number(row.hours_rendered ?? row.hours ?? 0), 0) || totalMinutes / 60;
      const footerTop = Math.min(left.bottom, right.bottom) - 1;
      dtrPage.drawRectangle({ x: 46, y: footerTop - 22, width: 702, height: 22, color: fillColor() });
      dtrPage.drawRectangle({ x: 748, y: footerTop - 22, width: 48, height: 22, color: fillColor() });
      dtrPage.drawLine({ start: { x: 46, y: footerTop }, end: { x: 796, y: footerTop }, thickness: 0.5, color: border });
      dtrPage.drawLine({ start: { x: 748, y: footerTop }, end: { x: 748, y: footerTop - 22 }, thickness: 0.5, color: border });
      dtrPage.drawLine({ start: { x: 46, y: footerTop - 22 }, end: { x: 796, y: footerTop - 22 }, thickness: 0.5, color: border });
      drawCentered(dtrPage, 46, 702, footerTop - 14, 'Total Recorded Hours', 8, bold, text);
      drawCentered(dtrPage, 748, 48, footerTop - 14, `${totalHours.toFixed(2)}`, 7.5, bold, text);
      dtrPage.drawText(`Page ${pageIndex + 1} of ${chunks.length}`, { x: 725, y: 24, size: 7, font: regular, color: muted });
    });
  };

  const fillColor = () => rgb(0.91, 0.94, 0.97);
  const newPage = () => {
    page = pdfDoc.addPage([pageWidth, pageHeight]);
    y = 800;
    page.drawText('UNIVERSITY OF SCIENCE AND TECHNOLOGY OF SOUTHERN PHILIPPINES', { x: 48, y, size: 9, font: bold, color: navy });
    y -= 14;
    page.drawText('OJTRACK - MONTHLY OJT COMPILATION', { x: 48, y, size: 8, font: regular, color: muted });
    y -= 25;
    page.drawText('Monthly compilation', { x: 48, y, size: 18, font: bold, color: navy });
    y -= 18;
    page.drawText(monthText, { x: 48, y, size: 10, font: regular, color: muted });
    y -= 18;
    page.drawLine({ start: { x: 48, y }, end: { x: 547, y }, thickness: 1.2, color: navy });
    y -= 22;
    [['Student', name], ['Student ID', studentNo], ['Program', program], ['Host company', company]].forEach(([label, value]) => {
      page.drawText(label, { x: 48, y, size: 8, font: bold, color: muted });
      page.drawText(safeText(value), { x: 150, y, size: 9, font: regular, color: text });
      y -= 14;
    });
    y -= 8;
  };
  const ensure = (height = 40) => { if (y < height + 45) newPage(); };
  const heading = (title) => {
    ensure(50);
    page.drawRectangle({ x: 48, y: y - 18, width: 499, height: 24, color: pale, borderColor: border, borderWidth: 0.6 });
    page.drawText(title, { x: 58, y: y - 10, size: 10, font: bold, color: navy });
    y -= 34;
  };

  if (includeAttendance) addAttendancePages();
  if (includeJournal) {
    newPage();
    heading(`Daily journal (${entries.length} entr${entries.length === 1 ? 'y' : 'ies'})`);
    (entries.length ? entries : [{}]).forEach((entry) => {
      ensure(90);
      page.drawText(`${safeText(entry.entry_date || '-')}  |  ${safeText(entry.status || 'No status')}`, { x: 48, y, size: 8.5, font: bold, color: navy });
      y -= 14;
      [['Activities', entry.activities], ['Learnings', entry.learnings], ['Challenges', entry.challenges]].forEach(([label, value]) => {
        if (!value) return;
        const lines = wrap(value, 88);
        page.drawText(`${label}:`, { x: 58, y, size: 7.5, font: bold, color: muted });
        lines.forEach((line, index) => page.drawText(line, { x: 120, y: y - (index * 11), size: 7.5, font: regular, color: text }));
        y -= Math.max(15, lines.length * 11 + 3);
      });
      page.drawLine({ start: { x: 48, y: y + 6 }, end: { x: 547, y: y + 6 }, thickness: 0.35, color: border });
      y -= 12;
    });
  }
  pdfDoc.getPages().forEach((currentPage) => currentPage.drawText('Generated from official OJTRACK records. This compilation is for review and evidence purposes.', { x: 48, y: 24, size: 7, font: regular, color: muted }));
  return pdfDoc.save();
}
