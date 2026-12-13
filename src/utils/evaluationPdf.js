import { USTP_LOGO_W, USTP_LOGO_H, USTP_LOGO_JPG_B64 } from './ustpLogoJpg';

function base64ToBinary(b64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i += 1) lookup[chars.charCodeAt(i)] = i;
  let out = '';
  for (let i = 0; i < b64.length; i += 4) {
    const a = lookup[b64.charCodeAt(i)];
    const b = lookup[b64.charCodeAt(i + 1)];
    const c = b64[i + 2] === '=' ? 0 : lookup[b64.charCodeAt(i + 2)];
    const d = b64[i + 3] === '=' ? 0 : lookup[b64.charCodeAt(i + 3)];
    out += String.fromCharCode((a << 2) | (b >> 4));
    if (b64[i + 2] !== '=') out += String.fromCharCode(((b & 15) << 4) | (c >> 2));
    if (b64[i + 3] !== '=') out += String.fromCharCode(((c & 3) << 6) | d);
  }
  return out;
}

function escapePdfText(text) {
  return String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

export function buildEvaluationPdfBytes(student, evaluations = []) {
  const lines = [];
  const addText = (font, size, x, y, text) => {
    lines.push(`BT /${font} ${size} Tf ${x} ${y} Td (${escapePdfText(text)}) Tj ET`);
  };
  const addLine = (x1, y1, x2, y2) => {
    lines.push(`0 G 0.5 w ${x1} ${y1} m ${x2} ${y2} l S`);
  };
  const addBox = (x, top, width, height) => {
    const bottom = top - height;
    lines.push(`0 G 0.5 w ${x} ${bottom} ${width} ${height} re S`);
  };

  // Exact USTP Logo Image (Top-Left)
  lines.push('q 44 0 0 48 44 764 cm /Im1 Do Q');

  // USTP Header
  addText('F2', 9, 119, 803, 'UNIVERSITY OF SCIENCE AND TECHNOLOGY');
  addText('F2', 9, 177, 790, 'OF SOUTHERN PHILIPPINES');
  addText('F1', 6.5, 122, 776, 'Alubijid | Balubal | Cagayan de Oro | Claveria | Jasaan');
  addText('F1', 6.5, 185, 766, 'Oroquieta | Panaon | Villanueva');

  // Document Code Box
  addBox(402, 808, 157, 42);
  addLine(402, 796, 559, 796);
  addLine(402, 782, 559, 782);
  addText('F1', 6.5, 445, 800, 'Document Code No.');
  addText('F2', 8, 424, 786, 'FM-USTP-OJT-04');
  addLine(443, 782, 443, 766);
  addLine(506, 782, 506, 766);
  addText('F1', 5.5, 408, 776, 'Rev. No.');
  addText('F1', 5.5, 450, 776, 'Effective Date');
  addText('F1', 5.5, 516, 776, 'Page No.');
  addText('F1', 6, 417, 769, '00');
  addText('F1', 6, 455, 769, '10.01.21');
  addText('F1', 6, 515, 769, '1 of 1');

  // Sheet Title
  addText('F2', 12, 204, 742, 'OJT EVALUATION SHEET');

  // Student Identity
  let y = 716;
  addText('F2', 13, 40, y, student?.name || 'Student');
  y -= 16;
  addText('F1', 9, 40, y, `Student ID: ${student?.studentId || '—'} | Program: ${student?.program || '—'}`);
  y -= 14;
  addText('F1', 9, 40, y, `Host Company: ${student?.company || '—'} | Status: ${student?.ojtStatus || '—'}`);
  y -= 18;

  if (!evaluations.length) {
    addText('F1', 9.5, 40, y, 'No evaluation records found for this student placement yet.');
  } else {
    evaluations.forEach((ev, idx) => {
      if (y < 100) return;
      if (Array.isArray(ev.sections) && ev.sections.length) {
        ev.sections.forEach((sec) => {
          if (y < 110) return;
          // Section Header Box
          addBox(36, y + 12, 523, 22);
          addText('F2', 9.5, 44, y - 2, String(sec.title || 'SECTION').toUpperCase());
          y -= 22;

          // Table Header Box
          addBox(36, y + 12, 523, 20);
          addLine(356, y + 12, 356, y - 8);
          addLine(426, y + 12, 426, y - 8);
          addText('F2', 8, 44, y - 1, 'QUESTION');
          addText('F2', 8, 364, y - 1, 'SCORE');
          addText('F2', 8, 434, y - 1, 'RATING');
          y -= 20;

          // Criteria Rows
          (sec.questions || []).forEach((qItem) => {
            if (y < 60) return;
            addBox(36, y + 12, 523, 15);
            addLine(356, y + 12, 356, y - 3);
            addLine(426, y + 12, 426, y - 3);
            addText('F1', 8, 44, y + 1, String(qItem.question || qItem.label || '').slice(0, 58));
            addText('F1', 8, 364, y + 1, `${qItem.score ?? '—'} / ${qItem.maxScore ?? 5}`);
            addText('F1', 7.5, 434, y + 1, String(qItem.rating || '—').toUpperCase());
            y -= 15;
          });
          y -= 6;
        });

        if (y > 40) {
          addBox(36, y + 12, 523, 20);
          addLine(356, y + 12, 356, y - 8);
          addText('F2', 8.5, 44, y - 1, `Trainee's performance: ${String(ev.ratingLabel || '—').toUpperCase()}`);
          addText('F2', 8.5, 364, y - 1, `Overall score: ${ev.overall_score ?? '—'} / 100`);
          y -= 22;

          addText('F1', 8.5, 40, y, `Overall equivalent: ${ev.overall_equivalent ?? ev.overall_score ?? '—'}`);
          y -= 16;

          addBox(36, y + 12, 523, 42);
          addText('F2', 8, 44, y - 1, 'Feedback to the trainee (general comments - strengths and improvements needed)');
          addText('F1', 8.5, 44, y - 16, String(ev.comments || 'No comments recorded.').slice(0, 95));
          y -= 48;

          addBox(36, y + 12, 523, 36);
          addLine(430, y + 12, 430, y - 24);
          addText('F1', 8, 44, y - 1, "Trainee's Signature");
          addLine(130, y - 6, 415, y - 6);
          addText('F1', 8, 438, y - 1, 'Date:');
          addLine(465, y - 6, 545, y - 6);
          addText('F1', 7.5, 44, y - 18, `Printed name: ${student?.name || '—'}`);
          y -= 36;

          addBox(36, y + 12, 523, 36);
          addLine(430, y + 12, 430, y - 24);
          addText('F1', 8, 44, y - 1, "Trainer's Signature");
          addLine(130, y - 6, 415, y - 6);
          addText('F1', 8, 438, y - 1, 'Date:');
          addLine(465, y - 6, 545, y - 6);
          addText('F1', 7.5, 44, y - 18, `Printed name: ${student?.company || '—'}`);
          y -= 40;
        }
      } else {
        addText('F2', 10, 40, y, `${idx + 1}. ${ev.title || 'OJT Performance Evaluation'}`);
        y -= 15;
        const scoreText = ev.score !== null && ev.score !== undefined ? `${ev.score} / ${ev.maxScore ?? 100}` : 'Pending';
        addText('F1', 8.5, 52, y, `Status: ${ev.status || 'pending'}   |   Score: ${scoreText}   |   Date: ${ev.submittedAt ? String(ev.submittedAt).slice(0, 10) : '—'}`);
        y -= 14;
        addText('F1', 8.5, 52, y, `Remarks: ${ev.remarks || 'No remarks recorded.'}`);
        y -= 22;
      }
    });
  }

  addText('F1', 7.5, 495, 24, 'Page 1 of 1');
  const stream = lines.join('\n');

  const logoBin = base64ToBinary(USTP_LOGO_JPG_B64);

  const objects = [
    '1 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '2 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    '3 0 obj\n<< /Type /Pages /Kids [5 0 R] /Count 1 >>\nendobj\n',
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Page /Parent 3 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 1 0 R /F2 2 0 R >> /XObject << /Im1 7 0 R >> >> /Contents 4 0 R >>\nendobj\n',
    '6 0 obj\n<< /Type /Catalog /Pages 3 0 R >>\nendobj\n',
    `7 0 obj\n<< /Type /XObject /Subtype /Image /Width ${USTP_LOGO_W} /Height ${USTP_LOGO_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logoBin.length} >>\nstream\n${logoBin}\nendstream\nendobj\n`,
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
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 6 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return pdf;
}

export function pdfStringToUint8Array(pdfStr) {
  const str = String(pdfStr || '');
  const u8 = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i += 1) {
    u8[i] = str.charCodeAt(i) & 0xff;
  }
  return u8;
}

export function resolveEvaluationRatingLabel({ score, maxScore, equivalent, rules, fallback = '' } = {}) {
  const numScore = Number(score);
  const numMax = Number(maxScore);
  const pct = Number.isFinite(numScore) && Number.isFinite(numMax) && numMax > 0
    ? Math.round((numScore / numMax) * 10000) / 100
    : numScore;

  if (Array.isArray(rules) && rules.length) {
    if (Number.isFinite(pct)) {
      const byPct = rules.find((r) => pct >= Number(r.score_min) && pct <= Number(r.score_max));
      if (byPct?.description) return String(byPct.description).toUpperCase();
    }
    if (equivalent !== null && equivalent !== undefined && equivalent !== '') {
      const eqNum = Number(equivalent);
      const byEq = rules.find((r) => Number(r.equivalent) === eqNum);
      if (byEq?.description) return String(byEq.description).toUpperCase();
    }
  }

  if (equivalent !== null && equivalent !== undefined && equivalent !== '') {
    const eq = Number(equivalent);
    if (Number.isFinite(eq)) {
      if (eq > 0 && eq <= 5) {
        if (eq <= 1.0) return 'EXCELLENT';
        if (eq <= 1.25) return 'VERY SATISFACTORY';
        if (eq <= 1.5) return 'SATISFACTORY';
        if (eq <= 1.75) return 'GOOD';
        if (eq <= 2.0) return 'PASSED';
        return 'NEEDS IMPROVEMENT';
      }
      if (eq > 5 && eq <= 100) {
        if (eq >= 96) return 'EXCELLENT';
        if (eq >= 91) return 'VERY SATISFACTORY';
        if (eq >= 86) return 'SATISFACTORY';
        if (eq >= 80) return 'GOOD';
        if (eq >= 75) return 'PASSED';
        return 'NEEDS IMPROVEMENT';
      }
    }
  }

  if (Number.isFinite(pct)) {
    if (pct >= 96) return 'EXCELLENT';
    if (pct >= 91) return 'VERY SATISFACTORY';
    if (pct >= 86) return 'SATISFACTORY';
    if (pct >= 80) return 'GOOD';
    if (pct >= 75) return 'PASSED';
    return 'NEEDS IMPROVEMENT';
  }

  return String(fallback || '').toUpperCase();
}

export function mapStudentEvalRequestToReview(request) {
  const sub = request?.submission || {};
  const form = request?.form || {};
  const rules = Array.isArray(form.rules) ? form.rules : [];
  const answers = Array.isArray(sub.answers) ? sub.answers : [];

  const sectionOrder = [];
  const bySection = new Map();
  if (Array.isArray(form.sections)) {
    form.sections.forEach((sec) => {
      const key = sec?.title || 'EVALUATION CRITERIA';
      if (!bySection.has(key)) {
        bySection.set(key, []);
        sectionOrder.push(key);
      }
    });
  }

  answers.forEach((ans) => {
    const key = ans.section_title || 'EVALUATION CRITERIA';
    if (!bySection.has(key)) {
      bySection.set(key, []);
      sectionOrder.push(key);
    }
    const maxScore = ans.maximum_points ?? 5;
    bySection.get(key).push({
      id: ans.id || ans.criterion_id,
      question: ans.criterion_label || ans.label || 'Criterion',
      score: ans.score ?? '—',
      maxScore,
      rating: resolveEvaluationRatingLabel({
        score: ans.score,
        maxScore,
        equivalent: ans.equivalent,
        rules,
        fallback: sub.overall_remark,
      }),
    });
  });

  const sections = sectionOrder
    .map((title) => ({ title, questions: bySection.get(title) || [] }))
    .filter((sec) => sec.questions.length > 0);

  return {
    id: request?.id,
    title: form.title || `${request?.evaluation_kind || 'OJT'} Performance Evaluation`,
    status: request?.status || 'submitted',
    score: sub.overall_score ?? null,
    overall_score: sub.overall_score ?? null,
    overall_equivalent: sub.overall_equivalent ?? sub.overall_score ?? null,
    maxScore: form.total_points ?? form.rating_max ?? 100,
    ratingLabel: sub.overall_remark || resolveEvaluationRatingLabel({
      score: sub.overall_score,
      maxScore: form.total_points ?? form.rating_max ?? 100,
      equivalent: sub.overall_equivalent,
      rules,
    }),
    remarks: sub.overall_remark || 'Official evaluation result',
    comments: sub.comments || '',
    submittedAt: sub.submitted_at || '',
    sections,
  };
}
