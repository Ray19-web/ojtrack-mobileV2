import { USTP_LOGO_W, USTP_LOGO_H, USTP_LOGO_HEX } from './ustpLogoData';

function escapePdfText(text) {
  return String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

export function buildReportCenterPdfBytes({ title, columns, rows, filtersText = 'All matching records', layout = 'summary', termLabel = 'All Terms' }) {
  const isDetailed = layout === 'detailed';
  const pageW = isDetailed ? 595 : 842;
  const pageH = isDetailed ? 842 : 595;
  const pages = [];
  let lines = [];

  const addText = (font, size, x, y, text, color = '0 0 0') => {
    lines.push(`${color} rg BT /${font} ${size} Tf ${x} ${y} Td (${escapePdfText(text)}) Tj ET`);
  };
  const addLine = (x1, y1, x2, y2, color = '0.78 0.82 0.88', width = 0.5) => {
    lines.push(`${color} RG ${width} w ${x1} ${y1} m ${x2} ${y2} l S 0 G`);
  };
  const addBox = (x, top, w, h, fill = null) => {
    const bottom = top - h;
    if (fill) {
      lines.push(`${fill} rg ${x} ${bottom} ${w} ${h} re f 0 0 0 rg`);
    }
    lines.push(`0.78 0.82 0.88 RG 0.5 w ${x} ${bottom} ${w} ${h} re S 0 G`);
  };

  const nowStr = new Date().toLocaleString('en-US', {
    month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const startPage = (pageLabel) => {
    if (lines.length) pages.push(lines.join('\n'));
    lines = [];
    const topY = pageH - 42;
    const logoW = 44;
    const logoH = Math.round((logoW * USTP_LOGO_H) / USTP_LOGO_W * 100) / 100;
    lines.push(`q ${logoW} 0 0 ${logoH} 34 ${topY - 28} cm /USTPLogo Do Q`);
    addText('F2', 8.5, 92, topY + 6, 'UNIVERSITY OF SCIENCE AND TECHNOLOGY OF SOUTHERN PHILIPPINES', '0.07 0.14 0.35');
    addText('F1', 6.5, 92, topY - 6, 'OJTRACK: WEB-BASED UNIVERSITY OJT MANAGEMENT AND MONITORING SYSTEM', '0.35 0.40 0.48');
    addText('F2', 13, 92, topY - 22, title || 'Student Progress Summary', '0.07 0.14 0.35');
    addText('F1', 7.5, pageW - 180, topY + 6, `Generated ${nowStr}`, '0.35 0.40 0.48');
    addText('F1', 7.5, pageW - 76, topY - 8, pageLabel, '0.35 0.40 0.48');
    addLine(34, topY - 32, pageW - 34, topY - 32, '0.05 0.23 0.40', 1.5);
    return topY - 48;
  };

  if (isDetailed) {
    (rows.length ? rows : [{}]).forEach((rec, rIdx) => {
      let y = startPage(`Record ${rIdx + 1}`);
      const recTitle = `${rec.name || rec.title || rec.studentName || 'Record'} — OJT record`;
      addText('F2', 14, 34, y, recTitle, '0.07 0.14 0.35');
      y -= 15;
      addText('F1', 9, 34, y, `${rec.student_id_no || rec.studentId || rec.id || '—'} · ${rec.program_code || rec.program || '—'}`, '0.35 0.40 0.48');
      y -= 16;
      addText('F2', 8, 34, y, `Viewer: Administrator · ADMIN | Academic term: ${termLabel}`, '0.07 0.14 0.35');
      y -= 12;
      addText('F1', 7.5, 34, y, `Filters: ${filtersText}`, '0.35 0.40 0.48');
      y -= 20;

      const drawSection = (secTitle, pairs) => {
        if (y < 90) return;
        addBox(34, y, pageW - 68, 22, '0.92 0.95 0.98');
        addText('F2', 9.5, 42, y - 15, secTitle, '0.07 0.14 0.35');
        y -= 22;
        pairs.forEach(([k, v]) => {
          if (y < 60) return;
          addBox(34, y, pageW - 68, 20);
          addLine(190, y, 190, y - 20);
          addText('F2', 8.5, 42, y - 13, k, '0.15 0.20 0.28');
          addText('F1', 8.5, 198, y - 13, String(v ?? '—').slice(0, 58), '0.15 0.20 0.28');
          y -= 20;
        });
        y -= 14;
      };

      drawSection('Profile and assignment', [
        ['Student / Record ID', rec.student_id_no || rec.studentId || rec.id || '—'],
        ['Program', rec.program_code || rec.program || '—'],
        ['Email / Contact', rec.email || rec.contact_number || rec.contact_person || '—'],
        ['Company / Host', rec.company_name || rec.company || '—'],
        ['Status', rec.ojtStatus || rec.ojt_status || rec.account_status || rec.latestStatus || rec.status || '—'],
      ]);

      drawSection('OJT placement and attendance', [
        ['OJT status', rec.ojtStatus || rec.ojt_status || rec.latestStatus || rec.status || '—'],
        ['Required hours', (rec.required_hours ?? rec.requiredHours) != null ? `${rec.required_hours ?? rec.requiredHours} hours` : '—'],
        ['Credited attendance', (rec.rendered_hours ?? rec.renderedHours) != null ? `${Number(rec.rendered_hours ?? rec.renderedHours).toFixed(1)} hours` : '—'],
      ]);

      addText('F1', 7, 34, 24, 'OJTRACK Reports & Exports - Detailed records remain limited to the viewer\'s authorized scope.', '0.4 0.45 0.5');
    });
  } else {
    let pageNum = 1;
    let y = startPage(`Page ${pageNum}`);
    addText('F2', 8.5, 34, y, `Viewer: Administrator · ADMIN | Academic term: ${termLabel}`, '0.07 0.14 0.35');
    y -= 13;
    addText('F1', 8, 34, y, `Filters: ${filtersText} | Exported records: ${rows.length}`, '0.35 0.40 0.48');
    y -= 18;

    const tableW = pageW - 68;
    const colCount = columns.length || 1;
    const colW = Math.floor(tableW / colCount);

    const drawTableHeader = () => {
      addBox(34, y, tableW, 22, '0.92 0.95 0.98');
      columns.forEach((col, idx) => {
        if (idx > 0) addLine(34 + idx * colW, y, 34 + idx * colW, y - 22);
        addText('F2', 8, 40 + idx * colW, y - 14, col.label || '', '0.07 0.14 0.35');
      });
      y -= 22;
    };

    drawTableHeader();
    rows.forEach((row) => {
      if (y < 54) {
        pageNum += 1;
        y = startPage(`Page ${pageNum}`);
        drawTableHeader();
      }
      addBox(34, y, tableW, 22);
      columns.forEach((col, idx) => {
        if (idx > 0) addLine(34 + idx * colW, y, 34 + idx * colW, y - 22);
        const val = String(row[col.key] ?? '—').slice(0, Math.max(14, Math.floor(colW / 5)));
        addText('F1', 8, 40 + idx * colW, y - 14, val, '0.15 0.20 0.28');
      });
      y -= 22;
    });
  }

  if (lines.length) pages.push(lines.join('\n'));

  const objects = [
    '1 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '2 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    '3 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + USTP_LOGO_W + ' /Height ' + USTP_LOGO_H + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length ' + (USTP_LOGO_HEX.length + 1) + ' >>\nstream\n' + USTP_LOGO_HEX + '>\nendstream\nendobj\n',
  ];

  const pageIds = [];
  pages.forEach((stream) => {
    const contentId = objects.length + 2;
    const pageId = contentId + 1;
    pageIds.push(`${pageId} 0 R`);
    objects.push(`${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`);
    objects.push(`${pageId} 0 obj\n<< /Type /Page /Parent 4 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 1 0 R /F2 2 0 R >> /XObject << /USTPLogo 3 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`);
  });

  const pagesObj = `4 0 obj\n<< /Type /Pages /Kids [${pageIds.join(' ')}] /Count ${pageIds.length} >>\nendobj\n`;
  const catalogObj = `${objects.length + 2} 0 obj\n<< /Type /Catalog /Pages 4 0 R >>\nendobj\n`;

  const allObjects = [objects[0], objects[1], objects[2], pagesObj, ...objects.slice(3), catalogObj];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of allObjects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${allObjects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= allObjects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${allObjects.length + 1} /Root ${allObjects.length} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return pdf;
}
