import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Btn, Card, Field, Pill, Sheet } from '../../../components/index';
import { s } from '../../../theme/index';
import { fetchEvalSubmissions } from '../../../lib/evaluations';

export function EvalSubmissionsSheet({ onClose }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    let active = true;
    fetchEvalSubmissions()
      .then((data) => {
        if (active) setRows(Array.isArray(data) ? data : []);
      })
      .catch((cause) => {
        if (active) setError(cause.message || 'Could not load form submissions.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((r) =>
      `${r.form_title || ''} ${r.student_name || ''} ${r.company_name || ''} ${r.status || ''}`
        .toLowerCase()
        .includes(query),
    );
  }, [rows, q]);

  return (
    <Sheet title="Form Submissions" onClose={onClose} footer={<Btn variant="ghost" label="Close" onPress={onClose} />}>
      <Field value={q} onChangeText={setQ} placeholder="Search form, student, company..." />
      {loading ? <Text style={s.muted}>Loading submissions…</Text> : null}
      {error ? <Text style={[s.err, { marginBottom: 10 }]}>⚠ {error}</Text> : null}
      {!loading && !error && filtered.length === 0 ? (
        <Text style={s.muted}>No evaluation submissions found.</Text>
      ) : null}
      {filtered.map((r, idx) => {
        const done = r.status === 'submitted' || r.status === 'completed';
        return (
          <Card key={`${r.id ?? 'sub'}-${idx}`} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <Text style={[s.h2, { flex: 1 }]}>{r.form_title}</Text>
              <Pill status={done ? 'approved' : 'pending'} label={done ? 'Completed' : 'Pending'} />
            </View>
            <Text style={{ fontWeight: '600', marginBottom: 2 }}>{r.student_name}</Text>
            <Text style={s.muted}>{r.company_name}</Text>
            {done && r.score != null ? (
              <Text style={{ marginTop: 6, fontWeight: '700' }}>
                Score: {r.score}{r.rating_label ? ` · ${r.rating_label}` : ''}
              </Text>
            ) : null}
          </Card>
        );
      })}
      <View style={{ height: 10 }} />
    </Sheet>
  );
}
