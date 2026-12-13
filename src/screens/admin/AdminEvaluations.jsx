import React, { useEffect, useState } from 'react';
import { Platform, View, Text } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Btn, Card, Empty, Notice, Pill, Row, Screen, SearchBar, Sheet } from '../../components/index';
import { C, s } from '../../theme/index';
import { fetchAdminAttendanceOversight, fetchAdminStudentEvaluation } from '../../lib/admin';
import { buildEvaluationPdfBytes, pdfStringToUint8Array } from '../../utils/evaluationPdf';
import { useApp } from '../../context/AppContext';

const PAGE_SIZE = 30;

export function AdminEvaluations() {
  const { notify } = useApp();
  const [q, setQ] = useState('');
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [evalModal, setEvalModal] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setLoading(true);
      fetchAdminAttendanceOversight({ search: q, status: 'completed', limit: PAGE_SIZE, offset })
        .then((res) => { if (active) { setData(res); setError(''); } })
        .catch((cause) => { if (active) setError(cause.message || 'Could not load completed OJT students.'); })
        .finally(() => { if (active) setLoading(false); });
    });
    return () => { active = false; };
  }, [q, offset]);

  const openEvaluation = async (student) => {
    setEvalModal({ student, loading: true, error: '', data: null });
    try {
      const res = await fetchAdminStudentEvaluation(student.id);
      setEvalModal({ student, loading: false, error: '', data: res });
    } catch (cause) {
      setEvalModal({ student, loading: false, error: cause.message || 'Could not load evaluation records.', data: null });
    }
  };

  const downloadPdf = async () => {
    if (!evalModal?.data) return;
    try {
      const pdfContent = buildEvaluationPdfBytes(evalModal.student, evalModal.data.evaluations);
      const pdfBytes = pdfStringToUint8Array(pdfContent);
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Evaluation-${evalModal.student.studentId || 'student'}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        notify('Evaluation PDF downloaded.');
      } else {
        const safeId = String(evalModal.student.studentId || 'student').replace(/[^a-zA-Z0-9_-]/g, '_');
        const file = new File(Paths.cache, `Evaluation-${safeId}.pdf`);
        file.create({ overwrite: true, intermediates: true });
        file.write(pdfBytes);
        const canShare = await Sharing.isAvailableAsync();
        if (!canShare) {
          throw new Error('File sharing is not available on this device.');
        }
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Evaluation - ${evalModal.student.name}`,
          UTI: 'com.adobe.pdf',
        });
      }
    } catch (cause) {
      notify(cause.message || 'Could not generate Evaluation PDF.', 'bad');
    }
  };

  const rows = data?.rows || [];
  return (
    <Screen title="Evaluations oversight" back>
      <Notice icon="shield">Select a completed OJT student to inspect their performance evaluation and download the report.</Notice>
      <SearchBar value={q} onChange={(v) => { setQ(v); setOffset(0); }} placeholder="Search completed student name or ID" />
      <View style={{ height: 14 }} />
      {loading && !data ? <Notice tone="warn" icon="clock">Loading OJT students…</Notice> : null}
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {data && !error && rows.length ? rows.map((st) => (
        <Card key={st.id} style={{ marginBottom: 10 }}>
          <Row
            onPress={() => openEvaluation(st)}
            avatar={st.name}
            title={st.name}
            subtitle={`${st.studentId || '—'} · ${st.program || '—'} · ${st.company}`}
            right={<Pill status={st.ojtStatus} />}
            chevron
          />
        </Card>
      )) : data && !error ? <Empty icon="clipboard" title="No OJT students" text="No ongoing or completed OJT students match your search." /> : null}
      {data && (offset > 0 || data.hasMore) ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
          <Btn small variant="ghost" label="Previous" disabled={offset === 0 || loading} onPress={() => setOffset((v) => Math.max(0, v - PAGE_SIZE))} />
          <Text style={[s.muted, { alignSelf: 'center' }]}>Page {Math.floor(offset / PAGE_SIZE) + 1}</Text>
          <Btn small variant="ghost" label="Next" disabled={!data.hasMore || loading} onPress={() => setOffset((v) => v + PAGE_SIZE)} />
        </View>
      ) : null}
      {evalModal ? (
        <Sheet title="Review Evaluation" onClose={() => setEvalModal(null)}
          footer={evalModal.data ? <Btn icon="download" label="Download PDF" onPress={downloadPdf} /> : null}>
          <Card style={{ marginBottom: 12, backgroundColor: '#F8FAFC' }}>
            <Text style={{ color: C.navy, fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginBottom: 4 }}>OJT EVALUATION FORM</Text>
            <Text style={s.h2}>{evalModal.student.name}</Text>
            <Text style={[s.muted, { marginTop: 2 }]}>{evalModal.student.studentId || '—'} · {evalModal.student.program || '—'}</Text>
            <Text style={[s.muted, { marginTop: 2 }]}>{evalModal.student.company || '—'}</Text>
            {evalModal.data?.evaluations?.[0]?.submittedAt ? (
              <Text style={[s.muted, { marginTop: 4 }]}>Completed {String(evalModal.data.evaluations[0].submittedAt).slice(0, 10)}</Text>
            ) : null}
          </Card>
          {evalModal.loading ? <Notice tone="warn" icon="clock">Loading evaluation records…</Notice> : null}
          {evalModal.error ? <Notice tone="bad" icon="alert-circle">{evalModal.error}</Notice> : null}
          {evalModal.data ? (
            evalModal.data.evaluations.length ? evalModal.data.evaluations.map((ev) => (
              <View key={ev.id}>
                {Array.isArray(ev.sections) && ev.sections.length ? ev.sections.map((sec, sIdx) => (
                  <Card key={sec.title || sIdx} style={{ marginBottom: 10 }}>
                    <Text style={{ color: C.navy, fontSize: 12, fontWeight: '700', letterSpacing: 0.4, marginBottom: 8 }}>
                      {String(sec.title || 'SECTION').toUpperCase()}
                    </Text>
                    {(sec.questions || []).map((qItem, qIdx) => (
                      <View key={qItem.id || qIdx} style={{ paddingVertical: 8, borderTopWidth: qIdx === 0 ? 0 : 1, borderTopColor: '#E2E8F0' }}>
                        <Text style={{ color: C.ink, fontSize: 13, fontWeight: '500', marginBottom: 4 }}>{qItem.question || qItem.label}</Text>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={{ color: C.navy, fontSize: 12.5, fontWeight: '700' }}>{qItem.score} / {qItem.maxScore ?? 5}</Text>
                          <Text style={{ color: C.muted, fontSize: 11.5, fontWeight: '600' }}>{String(qItem.rating || '').toUpperCase()}</Text>
                        </View>
                      </View>
                    ))}
                  </Card>
                )) : (
                  <Card style={{ marginBottom: 10 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <Text style={[s.h2, { flex: 1 }]}>{ev.title}</Text>
                      <Pill status={ev.status === 'submitted' || ev.status === 'completed' ? 'approved' : 'pending'} label={ev.status} />
                    </View>
                    <Text style={{ color: C.navy, fontWeight: '700', fontSize: 13.5, marginBottom: 4 }}>
                      Score: {ev.score !== null && ev.score !== undefined ? `${ev.score} / ${ev.maxScore}` : 'Pending'}
                    </Text>
                    <Text style={[s.muted, { marginTop: 4 }]}>{ev.remarks}</Text>
                  </Card>
                )}
              </View>
            )) : <Empty icon="clipboard" title="No evaluation records" text="No evaluation records found for this placement yet." />
          ) : null}
        </Sheet>
      ) : null}
    </Screen>
  );
}
