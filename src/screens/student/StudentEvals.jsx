import React, { useEffect, useState } from 'react';
import { Platform, View, Text } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Btn, Card, Empty, Notice, Pill, Screen, Sheet } from '../../components/index';
import { C, s } from '../../theme/index';
import { fetchEvaluationWorkspace } from '../../lib/evaluations';
import {
  buildEvaluationPdfBytes,
  mapStudentEvalRequestToReview,
  pdfStringToUint8Array,
} from '../../utils/evaluationPdf';
import { useApp } from '../../context/AppContext';
import { fmt } from '../../utils/dates';

export function StudentEvals() {
  const { session, store, notify } = useApp();
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const load = async () => {
    setError('');
    try {
      const data = await fetchEvaluationWorkspace();
      setRequests(data.requests || []);
    } catch (cause) {
      setError(cause.message || 'Could not load evaluations.');
    }
  };

  useEffect(() => {
    let active = true;
    fetchEvaluationWorkspace()
      .then((data) => {
        if (active) setRequests(data.requests || []);
      })
      .catch((cause) => {
        if (active) setError(cause.message || 'Could not load evaluations.');
      });
    return () => { active = false; };
  }, []);

  if (!requests && !error) {
    return (
      <Screen title="Evaluations" back>
        <Notice tone="warn" icon="clock">Loading official evaluation results…</Notice>
      </Screen>
    );
  }
  if (!requests) {
    return (
      <Screen title="Evaluations" back>
        <Notice tone="bad" icon="alert-circle">{error}</Notice>
        <Btn label="Try again" onPress={load} />
      </Screen>
    );
  }

  const submitted = requests.filter((request) => request.status === 'submitted' && request.submission);
  const liveProfile = store?.liveProfile;
  const selectedStudent = selected ? {
    name: selected.student_name || liveProfile?.name || session?.name || 'Student',
    studentId: selected.student_id_no || liveProfile?.student_id_no || session?.student_id_no || '—',
    program: selected.program_code || liveProfile?.program_code || session?.program || '—',
    company: selected.company_name || liveProfile?.company_name || '—',
    ojtStatus: liveProfile?.ojt_status || session?.ojt_status || 'completed',
  } : null;
  const selectedEval = selected ? mapStudentEvalRequestToReview(selected) : null;

  const downloadPdf = async () => {
    if (!selectedStudent || !selectedEval) return;
    setDownloading(true);
    try {
      const pdfContent = buildEvaluationPdfBytes(selectedStudent, [selectedEval]);
      const pdfBytes = pdfStringToUint8Array(pdfContent);
      const safeId = String(selectedStudent.studentId || 'student').replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = `Evaluation-${safeId}-${selectedEval.id || 'result'}.pdf`;

      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        notify('Evaluation PDF downloaded.');
      } else {
        const file = new File(Paths.cache, fileName);
        file.create({ overwrite: true, intermediates: true });
        file.write(pdfBytes);
        const canShare = await Sharing.isAvailableAsync();
        if (!canShare) {
          throw new Error('File sharing is not available on this device.');
        }
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Evaluation - ${selectedStudent.name}`,
          UTI: 'com.adobe.pdf',
        });
      }
    } catch (cause) {
      notify(cause.message || 'Could not generate Evaluation PDF.', 'bad');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Screen title="Evaluations" back>
      <Text style={s.h1}>Evaluation results</Text>
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {submitted.map((request) => (
        <Card key={request.id}>
          <Text style={s.h2}>{request.form?.title || `${request.evaluation_kind} evaluation`}</Text>
          <Text style={s.muted}>
            {request.company_name || 'Company'} · {fmt(String(request.submission.submitted_at).slice(0, 10))} · {request.form?.score_mode || 'official'} scoring
          </Text>
          <Text style={[s.big, { fontSize: 38, marginVertical: 10 }]}>{request.submission.overall_score}</Text>
          <Text style={{ color: C.text, fontSize: 13.5, lineHeight: 20 }}>
            {request.submission.overall_remark || 'Official evaluation result'}
          </Text>
          <Btn
            small
            variant="ghost"
            icon="eye"
            label="View score details"
            style={{ marginTop: 12 }}
            onPress={() => setSelected(request)}
          />
        </Card>
      ))}
      {!submitted.length ? (
        <Empty
          icon="star"
          title="No published evaluation yet"
          text="Your results will appear after your company submits the coordinator-issued evaluation."
        />
      ) : null}
      {selected && selectedStudent && selectedEval ? (
        <Sheet
          title="Review Evaluation"
          onClose={() => setSelected(null)}
          footer={<Btn icon="download" label={downloading ? 'Preparing…' : 'Download PDF'} disabled={downloading} onPress={downloadPdf} />}
        >
          <Card style={{ marginBottom: 12, backgroundColor: '#F8FAFC' }}>
            <Text style={{ color: C.navy, fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginBottom: 4 }}>
              OJT EVALUATION FORM
            </Text>
            <Text style={s.h2}>{selectedStudent.name}</Text>
            <Text style={[s.muted, { marginTop: 2 }]}>{selectedStudent.studentId || '—'} · {selectedStudent.program || '—'}</Text>
            <Text style={[s.muted, { marginTop: 2 }]}>{selectedStudent.company || '—'}</Text>
            {selectedEval.submittedAt ? (
              <Text style={[s.muted, { marginTop: 4 }]}>Completed {String(selectedEval.submittedAt).slice(0, 10)}</Text>
            ) : null}
          </Card>

          {Array.isArray(selectedEval.sections) && selectedEval.sections.length ? selectedEval.sections.map((sec, sIdx) => (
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
                <Text style={[s.h2, { flex: 1 }]}>{selectedEval.title}</Text>
                <Pill status="approved" label={selectedEval.status} />
              </View>
              <Text style={{ color: C.navy, fontWeight: '700', fontSize: 13.5, marginBottom: 4 }}>
                Score: {selectedEval.score !== null && selectedEval.score !== undefined ? `${selectedEval.score} / ${selectedEval.maxScore}` : 'Pending'}
              </Text>
              <Text style={[s.muted, { marginTop: 4 }]}>{selectedEval.remarks}</Text>
            </Card>
          )}

          {selectedEval.comments ? (
            <Card style={{ marginBottom: 10 }}>
              <Text style={{ color: C.navy, fontSize: 12, fontWeight: '700', letterSpacing: 0.4, marginBottom: 6 }}>
                SUPERVISOR FEEDBACK
              </Text>
              <Text style={{ color: C.ink, fontSize: 13, lineHeight: 19 }}>{selectedEval.comments}</Text>
            </Card>
          ) : null}
        </Sheet>
      ) : null}
    </Screen>
  );
}
