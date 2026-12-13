function escapePdfText(text) {
  return String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function formatIssuedDate(raw) {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: '2-digit' });
}

const TIMES_ADVANCES = [250,333,408,500,500,833,778,180,333,333,500,564,250,333,250,278,500,500,500,500,500,500,500,500,500,500,278,278,564,564,564,444,921,722,667,667,722,611,556,722,722,333,389,722,611,889,722,722,556,722,667,556,611,722,722,944,722,722,611,333,278,333,469,500,333,444,500,444,500,444,333,500,500,278,278,500,278,778,500,500,500,500,333,389,278,500,500,722,500,500,444,480,200,480,541];

function measureText(text, size, isBold = false) {
  let units = 0;
  for (const ch of String(text ?? '')) {
    const code = ch.charCodeAt(0) - 32;
    units += TIMES_ADVANCES[code] ?? 500;
  }
  return (units * size * (isBold ? 1.04 : 1)) / 1000;
}

export function buildCertificatePdfBytes(cert) {
  const lines = [];
  const centerX = (text, size, isBold = false, boxCenter = 421) => {
    const w = measureText(text, size, isBold);
    return Math.max(40, Math.round((boxCenter - w / 2) * 100) / 100);
  };

  const addText = (font, size, x, y, text, color = '0 0 0') => {
    lines.push(`${color} rg BT /${font} ${size} Tf ${x} ${y} Td (${escapePdfText(text)}) Tj ET`);
  };

  // Double navy border on A4 Landscape (842 x 595)
  lines.push('0.05 0.23 0.40 RG 2.2 w 22 22 798 551 re S');
  lines.push('0.05 0.23 0.40 RG 0.8 w 28 28 786 539 re S 0 G');

  const rawSnapshot = cert?.rendered_snapshot || cert?.snapshot || {};
  let snapshot = rawSnapshot;
  if (typeof rawSnapshot === 'string') {
    try { snapshot = JSON.parse(rawSnapshot); } catch { snapshot = {}; }
  }
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) snapshot = {};
  const company = String(cert?.company_name || snapshot.company_name || 'HOST TRAINING ESTABLISHMENT').toUpperCase();
  const studentName = String(cert?.student_name || snapshot.student_name || 'STUDENT TRAINEE').toUpperCase();
  const certNo = cert?.certificate_no || snapshot.certificate_no || '—';
  const issuedDate = formatIssuedDate(cert?.issued_at || snapshot.issued_at);
  const program = String(cert?.program_code || snapshot.program_code || snapshot.program_name || '—');
  const renderedHours = cert?.rendered_hours ?? snapshot.rendered_hours ?? (cert?.official_rendered_minutes != null ? Number(cert.official_rendered_minutes) / 60 : snapshot.official_rendered_minutes != null ? Number(snapshot.official_rendered_minutes) / 60 : null);
  const requiredHours = cert?.required_hours ?? snapshot.required_hours ?? null;
  const coordinator = String(cert?.coordinator_name || snapshot.coordinator_name || snapshot.coordinator || '—');
  const supervisor = String(
    cert?.supervisor_name
    || cert?.signatory_name
    || snapshot.supervisor_name
    || snapshot.company_supervisor_name
    || snapshot.supervisor
    || snapshot.signatory_name
    || snapshot.signatory
    || '',
  ).trim();
  const supervisorRole = String(
    cert?.supervisor_role
    || cert?.signatory_title
    || snapshot.supervisor_role
    || snapshot.supervisor_title
    || snapshot.position_title
    || snapshot.signatory_title
    || 'Training Supervisor',
  ).trim();

  // Header
  const rep = 'Republic of the Philippines';
  addText('F2', 11, centerX(rep, 11, true), 495, rep);
  addText('F2', 12, centerX(company, 12, true), 478, company, '0.05 0.23 0.40');
  const loc = 'Jasaan, Misamis Oriental';
  addText('F1', 10.5, centerX(loc, 10.5, false), 462, loc, '0.35 0.38 0.42');

  // Title
  const title = 'CERTIFICATE OF RECOGNITION';
  addText('F2', 24, centerX(title, 24, true), 412, title, '0.05 0.23 0.40');

  // Cert No & Certifies That
  const certLine = `Certificate No. ${certNo}`;
  addText('F1', 10, centerX(certLine, 10, false), 388, certLine, '0.4 0.43 0.47');
  const certifies = 'THIS CERTIFIES THAT';
  addText('F1', 11, centerX(certifies, 11, false), 366, certifies, '0.35 0.38 0.42');

  // Student Name + Underline
  addText('F2', 20, centerX(studentName, 20, true), 326, studentName);
  lines.push('0.45 0.48 0.52 RG 0.8 w 220 318 m 622 318 l S 0 G');

  // Body
  const body1 = `This is to certify that the student successfully completed the required OJT training hours at ${company}.`;
  addText('F1', 11, centerX(body1, 11, false), 282, body1, '0.15 0.17 0.2');

  const detail = `Program: ${program}   |   Official hours: ${renderedHours != null ? Number(renderedHours).toFixed(2) : '—'}${requiredHours != null ? ` / ${requiredHours}` : ''}`;
  addText('F1', 9.5, centerX(detail, 9.5, false), 250, detail, '0.35 0.38 0.42');

  const body2 = `In recognition of dedication, commitment, and performance during the On-the-Job Training program under ${coordinator}.`;
  addText('F3', 10.5, centerX(body2, 10.5, false), 218, body2, '0.35 0.38 0.42');

  // Signatures
  lines.push('0.35 0.38 0.42 RG 0.8 w 120 148 m 310 148 l S 0 G');
  if (supervisor) addText('F2', 10, centerX(supervisor, 10, true, 215), 132, supervisor, '0.35 0.38 0.42');
  addText('F1', 9, centerX(supervisorRole, 9, false, 215), 118, supervisorRole, '0.35 0.38 0.42');

  lines.push('0.35 0.38 0.42 RG 0.8 w 532 148 m 722 148 l S 0 G');
  addText('F2', 11, centerX(issuedDate, 11, true, 627), 132, issuedDate);
  addText('F1', 9.5, centerX('Date Issued', 9.5, false, 627), 118, 'Date Issued', '0.35 0.38 0.42');

  const stream = lines.join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >>\nendobj\n',
    '2 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold >>\nendobj\n',
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic >>\nendobj\n',
    '4 0 obj\n<< /Type /Pages /Kids [6 0 R] /Count 1 >>\nendobj\n',
    `5 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '6 0 obj\n<< /Type /Page /Parent 4 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 1 0 R /F2 2 0 R /F3 3 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '7 0 obj\n<< /Type /Catalog /Pages 4 0 R >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 7 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return pdf;
}
