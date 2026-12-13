import React, { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Btn, Card, Field, Notice, Pill, Sheet } from '../../components/index';
import { C, s } from '../../theme/index';
import { submitEvaluation } from '../../lib/evaluations';

export function EvalFillSheet({ request, onClose, onSubmitted }) {
  const form = request?.form || {};
  const isPoints = form.score_mode === 'points';
  const questions = useMemo(() => {
    const out = [];
    (form.sections || []).forEach((sec) => {
      (sec.criteria || []).forEach((c) => {
        out.push({
          id: c.id,
          section: sec.title || 'Section',
          label: c.label || 'Criterion',
          max: Number(c.maximum_points ?? c.max_score ?? c.weight ?? (isPoints ? 5 : 100)),
        });
      });
    });
    return out;
  }, [form.sections, isPoints]);

  const totalSteps = questions.length + 1; // +1 for final comments/submit step
  const [step, setStep] = useState(0);
  const [scores, setScores] = useState({});
  const [comments, setComments] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const curQ = step < questions.length ? questions[step] : null;
  const pct = totalSteps > 0 ? Math.round(((step + 1) / totalSteps) * 100) : 100;

  const next = () => {
    setError('');
    if (curQ) {
      const raw = scores[curQ.id];
      const num = Number(raw);
      if (raw === undefined || raw === '' || Number.isNaN(num) || num < 0 || num > curQ.max) {
        setError(`Enter a valid score from 0 to ${curQ.max}.`);
        return;
      }
    }
    setStep((p) => Math.min(totalSteps - 1, p + 1));
  };

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const payload = Object.fromEntries(
        questions.map((q) => [String(q.id), Number(scores[q.id] || 0)]),
      );
      await submitEvaluation({ requestId: request.id, scores: payload, comments });
      await onSubmitted?.('Evaluation submitted successfully.');
      onClose();
    } catch (cause) {
      setError(cause.message || 'Could not submit evaluation.');
    } finally {
      setBusy(false);
    }
  };

  const footer = (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Btn style={{ flex: 1 }} variant="ghost" label="‹ Previous" disabled={step === 0 || busy} onPress={() => { setError(''); setStep((p) => Math.max(0, p - 1)); }} />
      {curQ ? (
        <Btn style={{ flex: 1 }} label="Next ›" onPress={next} />
      ) : (
        <Btn style={{ flex: 1 }} label={busy ? 'Submitting…' : 'Submit Evaluation'} disabled={busy} onPress={submit} />
      )}
    </View>
  );

  return (
    <Sheet title="Surveys / Assessments" onClose={onClose} footer={footer}>
      <Text style={[s.muted, { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }]}>{form.title || 'OJT EVALUATION FORM'}</Text>
      <Text style={[s.h2, { marginTop: 2 }]}>{request.student_name}</Text>
      {request.program_code ? <Text style={[s.muted, { marginBottom: 10 }]}>{request.program_code}</Text> : <View style={{ height: 10 }} />}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
        <Text style={s.muted}>{curQ ? `Question ${step + 1} of ${questions.length}` : 'Final Review & Comments'}</Text>
        <Text style={{ fontWeight: '700', color: C.navy }}>{pct}%</Text>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: C.surfaceAlt, overflow: 'hidden', marginBottom: 12 }}>
        <View style={{ height: 6, width: `${pct}%`, backgroundColor: C.ok }} />
      </View>

      <Notice tone="info" icon="info">
        {isPoints ? 'Award points for each criterion. The final total is out of 100.' : 'Score each criterion from 0 to 100.'}
      </Notice>

      {error ? <Text style={[s.err, { marginTop: 8 }]}>⚠ {error}</Text> : null}

      {curQ ? (
        <Card style={{ marginTop: 12 }}>
          <Pill status="active" label={curQ.section} />
          <Text style={[s.h2, { marginTop: 10, marginBottom: 12 }]}>* {curQ.label}</Text>
          <Text style={s.label}>YOUR RATING *</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={[s.input, { width: 120 }]}>
              <TextInput
                value={scores[curQ.id] !== undefined ? String(scores[curQ.id]) : ''}
                onChangeText={(v) => { setError(''); setScores((p) => ({ ...p, [curQ.id]: v })); }}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={C.muted}
                style={{ flex: 1, color: C.text, paddingVertical: 0 }}
              />
            </View>
            <Text style={{ fontWeight: '700', color: C.muted }}>/ {curQ.max} {isPoints ? 'pts' : '%'}</Text>
          </View>
          <Text style={[s.muted, { marginTop: 6 }]}>Enter a number from 0 to {curQ.max}.</Text>
        </Card>
      ) : (
        <Card style={{ marginTop: 12 }}>
          <Field
            label="Evaluator Comments (Optional)"
            multiline
            value={comments}
            onChangeText={setComments}
            placeholder="Share strengths, areas for improvement, and overall feedback..."
          />
        </Card>
      )}
      <View style={{ height: 10 }} />
    </Sheet>
  );
}
