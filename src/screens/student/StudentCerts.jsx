import React, { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Btn, Card, Empty, KV, Notice, Pill, Row, Sheet, Screen } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { fetchCertificateWorkspace } from '../../lib/certificates';
import { buildCertificatePdfBytes } from '../../utils/certificatePdf';
import { fmt } from '../../utils/dates';

function certificateSnapshot(certificate) {
  const rawSnapshot = certificate?.rendered_snapshot || certificate?.snapshot || {};
  let snapshot = rawSnapshot;
  if (typeof rawSnapshot === 'string') {
    try { snapshot = JSON.parse(rawSnapshot); } catch { snapshot = {}; }
  }
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) snapshot = {};
  const topLevel = Object.fromEntries(Object.entries(certificate || {}).filter(([, value]) => value != null && value !== ''));
  return { ...snapshot, ...topLevel };
}

export function StudentCerts() {
  const { notify } = useApp();
  const [workspace, setWorkspace] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setError('');
    try {
      setWorkspace(await fetchCertificateWorkspace());
    } catch (cause) {
      setError(cause.message || 'Could not load certificates.');
    }
  };

  useEffect(() => {
    let active = true;
    fetchCertificateWorkspace()
      .then((data) => { if (active) setWorkspace(data); })
      .catch((cause) => { if (active) setError(cause.message || 'Could not load certificates.'); });
    return () => { active = false; };
  }, []);

  const downloadPdf = async () => {
    if (!selected) return;
    try {
      const official = certificateSnapshot(selected);
      const pdfContent = buildCertificatePdfBytes(official);
      const safeNo = String(official.certificate_no || 'certificate').replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = `Certificate-${safeNo}.pdf`;
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([pdfContent], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        notify('Certificate PDF downloaded.');
      } else {
        const file = new File(Paths.cache, fileName);
        file.write(pdfContent);
        if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Certificate - ${official.student_name || safeNo}`,
          UTI: 'com.adobe.pdf',
        });
      }
    } catch (cause) {
      notify(cause.message || 'Could not generate Certificate PDF.', 'bad');
    }
  };

  if (!workspace && !error) return <Screen title="Certificates" back><Notice tone="warn" icon="clock">Loading official certificates…</Notice></Screen>;
  if (!workspace) return <Screen title="Certificates" back><Notice tone="bad" icon="alert-circle">{error}</Notice><Btn label="Try again" onPress={load} /></Screen>;

  const certificates = workspace.issued_list || workspace.certificates || [];
  return (
    <Screen title="Certificates" back>
      <Text style={s.h1}>Certificates</Text>
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {certificates.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {certificates.map((certificate, index) => (
            <Row key={certificate.id || certificate.certificate_no || index} icon="award"
              title={certificate.certificate_no || 'Official certificate'}
              sub={`Issued ${certificate.issued_at ? fmt(String(certificate.issued_at).slice(0, 10)) : '—'}`}
              right={<Pill status="issued" />} last={index === certificates.length - 1} onPress={() => setSelected(certificate)} />
          ))}
        </Card>
      ) : <Empty icon="award" title="No certificate yet" text="Your company issues a permanent certificate once your official requirements are complete." />}
      {selected ? (() => {
        const official = certificateSnapshot(selected);
        const hours = official.rendered_hours ?? (official.official_rendered_minutes != null ? Number(official.official_rendered_minutes) / 60 : null);
        return (
          <Sheet title="Certificate snapshot" onClose={() => setSelected(null)} footer={<Btn icon="download" label="Download Certificate PDF" onPress={downloadPdf} />}>
            <Card>
              <View style={styles.certHeading}><View><Text style={s.h2}>{official.certificate_no || '—'}</Text><Text style={[s.muted, { marginTop: 4 }]}>Official and permanent record</Text></View><Pill status="issued" /></View>
              <KV k="Student" v={official.student_name || '—'} />
              <KV k="Program" v={official.program_code || official.program_name || '—'} />
              <KV k="Company" v={official.company_name || '—'} />
              <KV k="Rendered hours" v={hours != null ? `${Number(hours).toFixed(2)} hrs` : '—'} />
              <KV k="Required hours" v={official.required_hours != null ? `${official.required_hours} hrs` : '—'} />
              <KV k="Coordinator" v={official.coordinator_name || official.coordinator || '—'} />
              <KV k="Issued date" v={official.issued_at ? fmt(String(official.issued_at).slice(0, 10)) : '—'} last />
            </Card>
            <Notice icon="lock">This PDF is generated from the same official certificate snapshot used by certificate oversight. It is not a locally editable certificate.</Notice>
          </Sheet>
        );
      })() : null}
    </Screen>
  );
}

const styles = {
  certHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  pill: { color: C.navy },
};
