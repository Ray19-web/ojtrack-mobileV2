import React, { useEffect, useMemo, useState } from 'react';
import { Image, Platform, View, Text, TextInput } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Btn, Card, Chips, Empty, Icon, Notice, Pill, Sheet, Screen, Tap } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp, usePersist } from '../../context/AppContext';
import { fetchCertificateWorkspace, issueCertificate } from '../../lib/certificates';
import { supabase } from '../../lib/supabase';
import { buildCustomCertificatePdfBytes, uint8ToBase64 } from '../../utils/certificatePdfLib';
import { TplSheet } from './TplSheet';

export function SupCerts() {
  const { notify } = useApp();
  const [savedTpl, setSavedTpl] = usePersist('certTpl', null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [workspace, setWorkspace] = useState(null);
  const [selected, setSelected] = useState(null);
  const [tplOpen, setTplOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const downloadCertPdf = async ({ cert, sName, cName, cTitle, cBody, tpl }) => {
    setDownloading(true);
    try {
      const readFileBase64 = Platform.OS === 'web'
        ? null
        : (uri) => FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });

      const { bytes, leftLogoEmbedded, rightLogoEmbedded } = await buildCustomCertificatePdfBytes({
        cert,
        sName,
        cName,
        cTitle,
        cBody,
        tpl,
        readFileBase64,
      });

      const filename = `Certificate-${String(cert.certificate_no || 'ojt').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([bytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        const uri = `${FileSystem.cacheDirectory || FileSystem.documentDirectory}${filename}`;
        await FileSystem.writeAsStringAsync(uri, uint8ToBase64(bytes), {
          encoding: FileSystem.EncodingType.Base64,
        });
        const canShare = await Sharing.isAvailableAsync();
        if (!canShare) throw new Error('File sharing is not available on this device.');
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Download Certificate PDF',
          UTI: 'com.adobe.pdf',
        });
      }

      const missingLogo = (tpl.leftLogo && !leftLogoEmbedded) || (tpl.rightLogo && !rightLogoEmbedded);
      if (missingLogo) {
        notify('PDF downloaded, but a saved logo could not be read. Re-select it in Editable Template and save.', 'warn');
      } else {
        notify('Certificate PDF downloaded.');
      }
    } catch (cause) {
      notify(cause.message || 'Could not generate certificate PDF.', 'bad');
    } finally {
      setDownloading(false);
    }
  };

  const load = async (studentId = null) => {
    setError('');
    try {
      const data = await fetchCertificateWorkspace(studentId);
      setWorkspace(data);
      if (studentId) setSelected(data);
    } catch (cause) {
      setError(cause.message || 'Could not load certificates.');
    }
  };

  useEffect(() => {
    let active = true;
    fetchCertificateWorkspace()
      .then((data) => { if (active) setWorkspace(data); })
      .catch((cause) => { if (active) setError(cause.message || 'Could not load certificates.'); });
    if (supabase) {
      supabase.rpc('mobile_get_company_cert_template')
        .then(({ data, error: tplErr }) => { if (active && !tplErr && data) setSavedTpl(data); })
        .catch(() => {});
    }
    return () => { active = false; };
  }, [setSavedTpl]);

  const issue = async () => {
    if (!selected?.eligibility?.eligible || busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await issueCertificate(selected.selected_student_id);
      await load();
      setSelected(null);
      notify(`Official certificate ${result.certificate_no} issued.`);
    } catch (cause) {
      setError(cause.message || 'Certificate could not be issued.');
    } finally {
      setBusy(false);
    }
  };

  const trainees = useMemo(() => workspace?.trainees || [], [workspace]);
  const issuedList = useMemo(() => workspace?.issued_list || workspace?.certificates || [], [workspace]);
  const issuedByStudent = useMemo(() => {
    const map = new Map();
    issuedList.forEach((c) => {
      const sid = c.student_id || c.snapshot?.student_id;
      if (sid) map.set(Number(sid), c);
    });
    return map;
  }, [issuedList]);

  const enriched = useMemo(() => trainees.map((t) => {
    const issuedCert = issuedByStudent.get(Number(t.id));
    const certStatus = issuedCert ? 'issued' : (t.ojt_status === 'completed' || Number(t.rendered_hours || 0) >= Number(t.required_hours || 486)) ? 'eligible' : 'not_eligible';
    return { ...t, issuedCert, certStatus };
  }), [trainees, issuedByStudent]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return enriched.filter((t) => {
      if (filter !== 'all' && t.certStatus !== filter) return false;
      if (!query) return true;
      return `${t.name || ''} ${t.student_id_no || ''} ${t.program || ''}`.toLowerCase().includes(query);
    });
  }, [enriched, filter, q]);

  if (!workspace && !error) return <Screen title="Certificates"><Notice tone="warn" icon="clock">Loading official certificates…</Notice></Screen>;
  if (!workspace) return <Screen title="Certificates"><Notice tone="bad" icon="alert-circle">{error}</Notice><Btn label="Try again" onPress={() => load()} /></Screen>;

  return (
    <Screen title="Certificates">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={s.h1}>Student Certificates</Text>
          <Text style={s.muted}>Preview, issue, download, or share certificates.</Text>
        </View>
        <Btn small label="Editable Template" icon="edit-3" onPress={() => setTplOpen(true)} />
      </View>

      <View style={[s.input, { marginBottom: 10, gap: 8 }]}>
        <Icon name="search" size={16} color={C.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search students by name or ID..."
          placeholderTextColor={C.muted}
          style={{ flex: 1, color: C.text, paddingVertical: 0 }}
        />
      </View>

      <Chips
        value={filter}
        onChange={setFilter}
        options={[
          { k: 'all', l: `All (${enriched.length})` },
          { k: 'issued', l: `Issued (${enriched.filter((t) => t.certStatus === 'issued').length})` },
          { k: 'eligible', l: `Eligible (${enriched.filter((t) => t.certStatus === 'eligible').length})` },
          { k: 'not_eligible', l: `Not eligible (${enriched.filter((t) => t.certStatus === 'not_eligible').length})` },
        ]}
      />
      <View style={{ height: 10 }} />

      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}

      {filtered.length ? filtered.map((trainee) => {
        const pillStatus = trainee.certStatus === 'issued' ? 'approved' : trainee.certStatus === 'eligible' ? 'active' : 'inactive';
        const pillLabel = trainee.certStatus === 'issued' ? 'Issued' : trainee.certStatus === 'eligible' ? 'Eligible' : 'Not eligible';
        return (
          <Card key={trainee.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={s.h2}>{trainee.name}</Text>
                <Text style={s.muted}>
                  {trainee.student_id_no} · {trainee.program} · {trainee.ojt_status === 'completed' ? 'Completed' : 'Ongoing'}
                </Text>
              </View>
              <Pill status={pillStatus} label={pillLabel} />
              <Tap label="View certificate" onPress={() => load(trainee.id)} style={{ padding: 6 }}>
                <Icon name="eye" size={18} color={C.navy} />
              </Tap>
            </View>
          </Card>
        );
      }) : <Empty icon="award" title="No students found" text="No student certificates match your filter." />}

      {selected ? (() => {
        const elig = selected.eligibility || {};
        const cert = selected.issued_certificate;
        const tpl = savedTpl || workspace?.template || {};
        const sName = elig.student_name || cert?.snapshot?.student_name || 'Student';
        const cName = tpl.org || workspace?.company_name || cert?.snapshot?.company_name || 'Host Training Establishment';
        const hrs = Math.round((Number(elig.official_minutes || 0) / 60) * 100) / 100;
        const cTitle = (tpl.title || cert?.snapshot?.title || 'CERTIFICATE OF COMPLETION').toUpperCase();
        const cBody = (tpl.body || `This is to certify that {student_name} has successfully completed the required OJT training hours at {company_name}, with a total of {rendered_hours} rendered hours.`)
          .replace(/\{student_name\}/g, sName)
          .replace(/\{company_name\}/g, cName)
          .replace(/\{rendered_hours\}/g, String(hrs))
          .replace(/\{program\}/g, elig.program || 'OJT')
          .replace(/\{coordinator\}/g, elig.coordinator_name || '')
          .replace(/\{date\}/g, cert?.issued_at ? String(cert.issued_at).slice(0, 10) : new Date().toISOString().slice(0, 10));

        return (
          <Sheet
            title={sName}
            onClose={() => setSelected(null)}
            footer={
              cert ? (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Btn
                    style={{ flex: 1 }}
                    icon="download"
                    label={downloading ? 'Preparing…' : 'Download PDF'}
                    disabled={downloading}
                    onPress={() => downloadCertPdf({ cert, sName, cName, cTitle, cBody, tpl })}
                  />
                  <Pill status="approved" label="Sent to Student" />
                </View>
              ) : (
                <Btn
                  label={busy ? 'Issuing…' : elig.eligible ? 'Issue & Send Certificate' : 'Not Eligible Yet'}
                  icon="award"
                  disabled={!elig.eligible || busy}
                  onPress={issue}
                />
              )
            }
          >
            {!cert ? (
              <Notice tone={elig.eligible ? 'ok' : 'warn'} icon={elig.eligible ? 'check-circle' : 'info'}>
                {elig.eligible
                  ? 'All official eligibility checks passed. Issuing creates a permanent certificate record.'
                  : (elig.reasons || []).join(' ') || 'Certificate is not ready: OJT status must be completed and required hours met.'}
              </Notice>
            ) : null}

            <View style={{ marginTop: 10, padding: 16, borderWidth: 3, borderColor: C.navy, borderRadius: 6, backgroundColor: '#fff', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                {tpl.leftLogo ? <Image source={{ uri: tpl.leftLogo }} style={{ width: 42, height: 42, resizeMode: 'contain' }} /> : <View style={{ width: 42 }} />}
                <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 6 }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: C.navy }}>Republic of the Philippines</Text>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: C.navy, textAlign: 'center', marginTop: 2 }}>{cName}</Text>
                  {tpl.address ? <Text style={{ fontSize: 10, color: C.muted, textAlign: 'center' }}>{tpl.address}</Text> : null}
                  {tpl.phone ? <Text style={{ fontSize: 9, color: C.muted, textAlign: 'center' }}>Cellphone Number: {tpl.phone}</Text> : null}
                  {tpl.email ? <Text style={{ fontSize: 9, color: C.muted, textAlign: 'center' }}>Email: {tpl.email}</Text> : null}
                </View>
                {tpl.rightLogo ? <Image source={{ uri: tpl.rightLogo }} style={{ width: 42, height: 42, resizeMode: 'contain' }} /> : <View style={{ width: 42 }} />}
              </View>
              <Text style={{ fontSize: 15, fontWeight: '800', color: C.navy, textAlign: 'center', marginTop: 12, letterSpacing: 0.6 }}>{cTitle}</Text>
              {cert?.certificate_no ? <Text style={{ fontSize: 10, color: C.muted, marginTop: 2 }}>Certificate No. {cert.certificate_no}</Text> : null}
              <Text style={{ fontSize: 9, color: C.muted, marginTop: 8, letterSpacing: 1 }}>THIS CERTIFIES THAT</Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: C.text, textAlign: 'center', marginTop: 6, borderBottomWidth: 1, borderBottomColor: C.border, paddingBottom: 4 }}>{sName}</Text>
              <Text style={{ fontSize: 11, color: C.text, textAlign: 'center', marginTop: 10, lineHeight: 16 }}>{cBody}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginTop: 18 }}>
                <View style={{ alignItems: 'center', flex: 1 }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: C.text }}>{tpl.signatory || 'Training Supervisor'}</Text>
                  <Text style={{ fontSize: 9, color: C.muted }}>{tpl.signatoryTitle || 'Authorized Signatory'}</Text>
                </View>
                <View style={{ alignItems: 'center', flex: 1 }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: C.text }}>{cert?.issued_at ? String(cert.issued_at).slice(0, 10) : 'Preview — Not Issued'}</Text>
                  <Text style={{ fontSize: 9, color: C.muted }}>Issue Date</Text>
                </View>
              </View>
            </View>
            <View style={{ height: 10 }} />
          </Sheet>
        );
      })() : null}

      {tplOpen ? (
        <TplSheet
          tpl={savedTpl || workspace?.template || {
            org: workspace?.company_name || '',
            title: 'Certificate of Completion',
            body: 'This is to certify that {student_name} of {program} has successfully completed the required OJT training hours at {company_name}, with a total of {rendered_hours} rendered hours.',
            signatory: '',
          }}
          onClose={() => setTplOpen(false)}
          onSave={async (nextTpl) => {
            setSavedTpl(nextTpl);
            setTplOpen(false);
            try {
              if (supabase) {
                const { error: saveErr } = await supabase.rpc('mobile_save_company_cert_template', { p_template: nextTpl });
                if (saveErr) throw new Error(saveErr.message);
              }
              notify('Certificate template saved to database.');
            } catch (cause) {
              notify(cause.message || 'Saved locally, but could not sync to database.');
            }
          }}
        />
      ) : null}
    </Screen>
  );
}
