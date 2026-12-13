import React, { useMemo, useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Card, Field, Notice, Screen } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { submitEvaluation } from '../../lib/evaluations';

export function EvalFill({ params }) {
  const { nav, notify } = useApp();
  const request = params.request;
  const [scores, setScores] = useState({});
  const [comments, setComments] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const criteria = useMemo(() => (request.form?.sections || []).flatMap((section) => (section.criteria || []).map((criterion) => ({ ...criterion, section: section.title }))), [request]);
  const mode = request.form?.score_mode || 'percentage';
  const maxFor = (criterion) => mode === 'points' ? Number(criterion.maximum_points || criterion.weight || 0) : 100;
  const total = criteria.reduce((sum, criterion) => sum + Number(scores[criterion.id] || 0), 0);
  const max = criteria.reduce((sum, criterion) => sum + maxFor(criterion), 0);
  const submitted = request.status === 'submitted';
  const submit = async () => {
    const invalid = criteria.find((criterion) => { const raw = String(scores[criterion.id] ?? '').trim(); const score = Number(raw); return !raw || !Number.isInteger(score) || score < 0 || score > maxFor(criterion); });
    if (invalid) { setErr(`Enter a whole-number score from 0 to ${maxFor(invalid)} for ${invalid.label}.`); return; }
    setBusy(true); setErr('');
    try { const result = await submitEvaluation({ requestId: request.id, scores: Object.fromEntries(Object.entries(scores).map(([id, score]) => [id, String(score)])), comments }); notify(result.idempotent ? 'This evaluation was already submitted.' : 'Evaluation submitted and shared with the student and coordinator.'); await params.onChanged?.(); nav.pop(); } catch (cause) { setErr(cause.message || 'Evaluation could not be submitted.'); } finally { setBusy(false); }
  };
  if (submitted) return <Screen title="Evaluation" back><Text style={s.h1}>{request.student_name}</Text><Card><Text style={s.muted}>Official result</Text><Text style={s.big}>{request.submission?.overall_score ?? '—'}</Text><Text style={s.muted}>{request.submission?.overall_remark || 'Submitted evaluation'}</Text></Card><Notice icon="lock">This evaluation has been submitted and cannot be changed from the mobile app.</Notice></Screen>;
  return (
    <Screen title="Evaluate" back>
      <Text style={s.h1}>{request.student_name}</Text><Text style={[s.muted, { marginBottom: 14 }]}>{request.form?.title || 'Evaluation'} · {mode === 'points' ? 'point-based scoring' : 'percentage scoring'}</Text>
      <Notice icon="info">Complete every criterion before submitting. Submission is final and will be visible to the coordinator and student.</Notice>
      {criteria.map((criterion, index) => <View key={criterion.id} style={s.card}><Text style={s.muted}>{criterion.section}</Text><Text style={[s.h2, { marginTop: 3 }]}>{criterion.label}</Text>{criterion.description ? <Text style={[s.muted, { marginTop: 4 }]}>{criterion.description}</Text> : null}<Field label={`Score (0–${maxFor(criterion)})`} value={String(scores[criterion.id] ?? '')} keyboardType="number-pad" onChangeText={(value) => { setErr(''); setScores((previous) => ({ ...previous, [criterion.id]: value.replace(/[^0-9]/g, '') })); }} /><Text style={[s.muted, { marginTop: -6 }]}>{index + 1} of {criteria.length}</Text></View>)}
      <Card><Text style={s.muted}>Current total</Text><Text style={[s.big, { color: C.navy }]}>{total} / {max}</Text></Card>
      <Field label="Comments (optional)" placeholder="Add feedback for the trainee" multiline value={comments} onChangeText={setComments} />
      {err ? <Notice tone="bad" icon="alert-circle">{err}</Notice> : null}
      <Btn label={busy ? 'Submitting…' : 'Submit evaluation'} icon="send" disabled={busy || !criteria.length} onPress={submit} />
    </Screen>
  );
}
