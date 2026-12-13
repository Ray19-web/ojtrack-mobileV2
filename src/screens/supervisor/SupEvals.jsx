import React, { useEffect, useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Btn, Empty, Icon, Notice, Pill, Screen, Seg, Tap } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { fetchEvaluationWorkspace } from '../../lib/evaluations';
import { EvalReviewSheet } from '../coordinator/sheets/EvalReviewSheet';
import { EvalFillSheet } from './EvalFillSheet';

export function SupEvals() {
  const { notify } = useApp();
  const [tab, setTab] = useState('pending');
  const [q, setQ] = useState('');
  const [requests, setRequests] = useState(null);
  const [reviewItem, setReviewItem] = useState(null);
  const [fillItem, setFillItem] = useState(null);
  const [error, setError] = useState('');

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
      .then((data) => { if (active) setRequests(data.requests || []); })
      .catch((cause) => { if (active) setError(cause.message || 'Could not load evaluations.'); });
    return () => { active = false; };
  }, []);

  const list = useMemo(() => requests || [], [requests]);
  const pendingCount = useMemo(() => list.filter((r) => r.status === 'pending').length, [list]);
  const doneCount = useMemo(() => list.filter((r) => r.status === 'submitted' || r.status === 'completed').length, [list]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return list.filter((r) => {
      const isDone = r.status === 'submitted' || r.status === 'completed';
      if (tab === 'pending' && isDone) return false;
      if (tab === 'done' && !isDone) return false;
      if (!query) return true;
      return `${r.student_name || ''} ${r.student_id_no || ''} ${r.program_code || ''} ${r.form?.title || ''}`
        .toLowerCase()
        .includes(query);
    });
  }, [list, tab, q]);

  if (requests === null && !error) {
    return <Screen title="Evaluations" back><Notice tone="warn" icon="clock">Loading official evaluation requests…</Notice></Screen>;
  }
  if (requests === null) {
    return <Screen title="Evaluations" back><Notice tone="bad" icon="alert-circle">{error}</Notice><Btn label="Try again" onPress={load} /></Screen>;
  }

  return (
    <Screen title="Evaluations" back>
      <Text style={s.h1}>Evaluations</Text>
      <Text style={[s.muted, { marginBottom: 10 }]}>Rate trainee performance</Text>

      <Seg
        value={tab}
        onChange={setTab}
        options={[
          { k: 'pending', l: `For Evaluation (${pendingCount})` },
          { k: 'done', l: `Evaluated (${doneCount})` },
        ]}
      />

      <View style={[s.input, { marginBottom: 12, gap: 8 }]}>
        <Icon name="search" size={16} color={C.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search by ID, name..."
          placeholderTextColor={C.muted}
          style={{ flex: 1, color: C.text, paddingVertical: 0 }}
        />
      </View>

      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}

      {filtered.length ? filtered.map((request) => {
        const submitted = request.status === 'submitted' || request.status === 'completed';
        return (
          <Tap
            key={request.id}
            label={`${request.form?.title || 'Evaluation'} for ${request.student_name}`}
            onPress={() => {
              if (submitted) {
                setReviewItem({
                  id: request.id,
                  form_title: request.form?.title || 'OJT Evaluation Form',
                  student_name: request.student_name,
                  score: request.submission?.overall_score,
                });
              } else {
                setFillItem(request);
              }
            }}
            style={s.card}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <Text style={[s.h2, { flex: 1 }]}>{request.form?.title || 'OJT Evaluation Form'}</Text>
              <Pill status={submitted ? 'completed' : 'pending'} label={submitted ? 'Completed' : 'Pending'} />
            </View>
            <Text style={{ fontWeight: '600', marginTop: 4 }}>{request.student_name}</Text>
            <Text style={s.muted}>
              {[request.student_id_no, request.program_code].filter(Boolean).join(' · ') || 'Trainee'}
              {submitted ? ` · Score: ${request.submission?.overall_score ?? '—'}` : ''}
            </Text>
          </Tap>
        );
      }) : (
        <Empty
          icon="clipboard"
          title={tab === 'pending' ? 'No pending evaluations' : 'No evaluated trainees'}
          text={tab === 'pending' ? 'Evaluations sent by a coordinator will appear here.' : 'Completed evaluations will appear here.'}
        />
      )}
      {reviewItem ? <EvalReviewSheet item={reviewItem} onClose={() => setReviewItem(null)} /> : null}
      {fillItem ? (
        <EvalFillSheet
          request={fillItem}
          onClose={() => setFillItem(null)}
          onSubmitted={async (msg) => {
            await load();
            notify(msg || 'Evaluation submitted.');
          }}
        />
      ) : null}
    </Screen>
  );
}
