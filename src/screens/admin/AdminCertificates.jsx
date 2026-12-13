import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Btn, Card, Empty, KV, Notice, Pill, Row, Screen, SearchBar, Sheet } from '../../components/index';
import { fetchAdminCertificatesOversight } from '../../lib/admin';
import { buildCertificatePdfBytes } from '../../utils/certificatePdf';
import { useApp } from '../../context/AppContext';

export function AdminCertificates() {
  const { notify } = useApp();
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    fetchAdminCertificatesOversight()
      .then((res) => { if (active) { setData(res); setError(''); } })
      .catch((cause) => { if (active) setError(cause.message || 'Could not load certificates.'); });
    const downloadPdf = async () => {
    if (!selected) return;
    try {
      const pdfContent = buildCertificatePdfBytes(selected);
      const safeNo = String(selected.certificate_no || 'certificate').replace(/[^a-zA-Z0-9_-]/g, '_');
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([pdfContent], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Certificate-${safeNo}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        notify('Certificate PDF downloaded.');
      } else {
        const file = new File(Paths.cache, `Certificate-${safeNo}.pdf`);
        file.write(pdfContent);
        const canShare = await Sharing.isAvailableAsync();
        if (!canShare) {
          throw new Error('File sharing is not available on this device.');
        }
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Certificate - ${selected.student_name || safeNo}`,
          UTI: 'com.adobe.pdf',
        });
      }
    } catch (cause) {
      notify(cause.message || 'Could not generate Certificate PDF.', 'bad');
    }
  };

  return () => { active = false; };
  }, []);

  const needle = q.trim().toLowerCase();
  const rows = (data?.certificates || []).filter((c) => {
    if (!needle) return true;
    return `${c.certificate_no || ''} ${c.student_name || ''} ${c.company_name || ''} ${c.program_code || ''}`.toLowerCase().includes(needle);
  });

  const downloadPdf = async () => {
    if (!selected) return;
    try {
      const pdfContent = buildCertificatePdfBytes(selected);
      const safeNo = String(selected.certificate_no || 'certificate').replace(/[^a-zA-Z0-9_-]/g, '_');
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([pdfContent], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Certificate-${safeNo}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        notify('Certificate PDF downloaded.');
      } else {
        const file = new File(Paths.cache, `Certificate-${safeNo}.pdf`);
        file.write(pdfContent);
        const canShare = await Sharing.isAvailableAsync();
        if (!canShare) {
          throw new Error('File sharing is not available on this device.');
        }
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Certificate - ${selected.student_name || safeNo}`,
          UTI: 'com.adobe.pdf',
        });
      }
    } catch (cause) {
      notify(cause.message || 'Could not generate Certificate PDF.', 'bad');
    }
  };

  return (
    <Screen title="Certificates oversight" back>
      <Notice icon="shield">Read-only issued OJT completion certificates and immutable snapshots.</Notice>
      <SearchBar value={q} onChange={setQ} placeholder="Search certificate #, student, or company" />
      {!data && !error ? <Notice tone="warn" icon="clock">Loading official certificates…</Notice> : null}
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {data && !error && rows.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {rows.map((c, i) => (
            <Row key={c.id || c.certificate_no || i} icon="award" title={c.student_name || c.certificate_no || 'Certificate'}
              sub={`${c.certificate_no || '—'} · ${c.company_name || 'Company'} · ${c.issued_at ? String(c.issued_at).slice(0, 10) : ''}`}
              right={<Pill status="issued" />} last={i === rows.length - 1} onPress={() => setSelected(c)} />
          ))}
        </Card>
      ) : data && !error ? <Empty icon="award" title="No issued certificates" text="Issued completion certificates will appear here." /> : null}
      {selected ? (
        <Sheet title="Certificate snapshot" onClose={() => setSelected(null)}
          footer={<Btn icon="download" label="Download Certificate PDF" onPress={downloadPdf} />}>
          <Card>
            <KV k="Certificate #" v={selected.certificate_no || '—'} />
            <KV k="Student" v={selected.student_name || '—'} />
            <KV k="Program" v={selected.program_code || '—'} />
            <KV k="Company" v={selected.company_name || '—'} />
            <KV k="Rendered hours" v={selected.rendered_hours != null ? `${selected.rendered_hours} hrs` : '—'} />
            <KV k="Issued date" v={selected.issued_at ? String(selected.issued_at).slice(0, 10) : '—'} last />
          </Card>
        </Sheet>
      ) : null}
    </Screen>
  );
}
