import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Card, Empty, Notice, Sheet, Screen } from '../../components/index';
import { s } from '../../theme/index';
import { fetchCertificateWorkspace } from '../../lib/certificates';
import { fmt } from '../../utils/dates';

export function StudentCerts() {
  const [workspace, setWorkspace] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const load = async () => { setError(''); try { setWorkspace(await fetchCertificateWorkspace()); } catch (cause) { setError(cause.message || 'Could not load certificates.'); } };
  useEffect(() => { let active = true; fetchCertificateWorkspace().then((data) => { if (active) setWorkspace(data); }).catch((cause) => { if (active) setError(cause.message || 'Could not load certificates.'); }); return () => { active = false; }; }, []);
  if (!workspace && !error) return <Screen title="Certificates" back><Notice tone="warn" icon="clock">Loading official certificates…</Notice></Screen>;
  if (!workspace) return <Screen title="Certificates" back><Notice tone="bad" icon="alert-circle">{error}</Notice><Btn label="Try again" onPress={load} /></Screen>;
  const certificates = workspace.issued_list || workspace.certificates || [];
  return (
    <Screen title="Certificates" back>
      <Text style={s.h1}>Certificates</Text>
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {certificates.length ? certificates.map((certificate) => <Card key={certificate.id}><Text style={s.h2}>{certificate.certificate_no}</Text><Text style={s.muted}>Issued {fmt(String(certificate.issued_at).slice(0, 10))}</Text><View style={{ height: 12 }} /><Btn small icon="eye" label="View official details" onPress={() => setSelected(certificate)} /></Card>) : <Empty icon="award" title="No certificate yet" text="Your company issues a permanent certificate once your official requirements are complete." />}
      {selected ? <Sheet title="Official certificate" onClose={() => setSelected(null)}><Text style={s.h2}>{selected.certificate_no}</Text><Text style={[s.muted, { marginTop: 4 }]}>Issued {fmt(String(selected.issued_at).slice(0, 10))}</Text><Notice icon="lock">This is an official, permanent certificate record. PDF export is not available in this app yet, so no download is claimed.</Notice><Card><Text style={s.muted}>Student</Text><Text style={s.h2}>{selected.snapshot?.student_name || selected.student_name || '—'}</Text><Text style={[s.muted, { marginTop: 8 }]}>Company</Text><Text>{selected.snapshot?.company_name || selected.company_name || '—'}</Text><Text style={[s.muted, { marginTop: 8 }]}>Official hours</Text><Text>{Number(selected.snapshot?.official_rendered_minutes || 0) / 60} hrs</Text></Card></Sheet> : null}
    </Screen>
  );
}
