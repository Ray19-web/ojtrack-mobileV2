import { PDFDocument, StandardFonts, rgb } from 'pdf-lib/cjs/index.js';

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
  const border = rgb(0.80, 0.84, 0.89);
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
    const info = [
      ['Student', name],
      ['Student ID', studentNo],
      ['Program', program],
      ['Host company', company],
    ];
    info.forEach(([label, value]) => {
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
  const drawCell = (x, width, value, boldCell = false) => page.drawText(safeText(value).slice(0, Math.max(10, Math.floor(width / 5.2))), { x, y: y - 12, size: 7.5, font: boldCell ? bold : regular, color: text });

  newPage();
  if (includeAttendance) {
    heading(`Attendance DTR (${rows.length} day${rows.length === 1 ? '' : 's'})`);
    const cols = [{ label: 'Date', width: 82 }, { label: 'Time in', width: 92 }, { label: 'Time out', width: 92 }, { label: 'Hours', width: 72 }, { label: 'Credited minutes', width: 110 }];
    let x = 48;
    cols.forEach((col) => { drawCell(x, col.width, col.label, true); x += col.width; });
    y -= 22;
    page.drawLine({ start: { x: 48, y: y + 8 }, end: { x: 547, y: y + 8 }, thickness: 0.6, color: border });
    (rows.length ? rows : [{}]).forEach((row) => {
      ensure(34);
      x = 48;
      [row.date || '-', row.time_in || '-', row.time_out || '-', row.hours_rendered ?? '-', row.credited_minutes ?? '-'].forEach((value, index) => { drawCell(x, cols[index].width, value); x += cols[index].width; });
      y -= 20;
      page.drawLine({ start: { x: 48, y: y + 7 }, end: { x: 547, y: y + 7 }, thickness: 0.35, color: border });
    });
    const totalMinutes = rows.reduce((sum, row) => sum + Number(row.credited_minutes || 0), 0);
    y -= 8;
    page.drawText(`Total credited hours: ${(totalMinutes / 60).toFixed(2)}`, { x: 48, y, size: 9, font: bold, color: navy });
    y -= 24;
  }
  if (includeJournal) {
    heading(`Daily journal (${entries.length} entr${entries.length === 1 ? 'y' : 'ies'})`);
    (entries.length ? entries : [{}]).forEach((entry) => {
      ensure(90);
      page.drawText(`${safeText(entry.entry_date || '-')}  |  ${safeText(entry.status || 'No status')}`, { x: 48, y, size: 8.5, font: bold, color: navy });
      y -= 14;
      [['Activities', entry.activities], ['Learnings', entry.learnings], ['Challenges', entry.challenges]].forEach(([label, value]) => {
        if (!value) return;
        const lines = wrap(value, 88);
        page.drawText(`${label}:`, { x: 58, y, size: 7.5, font: bold, color: muted });
        lines.forEach((line, index) => { page.drawText(line, { x: 120, y: y - (index * 11), size: 7.5, font: regular, color: text }); });
        y -= Math.max(15, lines.length * 11 + 3);
      });
      page.drawLine({ start: { x: 48, y: y + 6 }, end: { x: 547, y: y + 6 }, thickness: 0.35, color: border });
      y -= 12;
    });
  }
  pdfDoc.getPages().forEach((currentPage) => {
    currentPage.drawText('Generated from official OJTRACK records. This compilation is for review and evidence purposes.', { x: 48, y: 24, size: 7, font: regular, color: muted });
  });
  return pdfDoc.save();
}
