import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Card, Chips, DtrCustomizeSheet, Empty, Notice, Pill, Row, Screen, SearchBar, Sheet } from '../../components/index';
import { C, s } from '../../theme/index';
import { fetchAdminAttendanceOversight, fetchAdminStudentDtr } from '../../lib/admin';
import { useApp } from '../../context/AppContext';

const PAGE_SIZE = 30;

export function AdminAttendance() {
  const { notify } = useApp();
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [dtr, setDtr] = useState(null);
  const [customizeDtr, setCustomizeDtr] = useState(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      fetchAdminAttendanceOversight({ search: q, status: statusFilter, offset, limit: PAGE_SIZE })
        .then((res) => { if (active) { setData(res); setError(''); } })
        .catch((cause) => { if (active) setError(cause.message || 'Could not load students.'); })
        .finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [q, statusFilter, offset]);

  const openStudent = async (student) => {
    setDtr({ student, loading: true, error: '', data: null });
    try {
      const res = await fetchAdminStudentDtr(student.id);
      setDtr({ student, loading: false, error: '', data: res });
    } catch (cause) {
      setDtr({ student, loading: false, error: cause.message || 'Could not load DTR records.', data: null });
    }
  };

  const openCustomize = () => {
    if (!dtr?.data?.days?.length) return;
    setCustomizeDtr({ student: dtr.student, days: dtr.data.days });
    setDtr(null);
  };

  const rows = data?.rows || [];
  return (
    <Screen title="Attendance oversight" back>
      <Notice icon="shield">Select an ongoing OJT student to inspect their official Daily Time Record (DTR).</Notice>
      <SearchBar value={q} onChange={(v) => { setQ(v); setOffset(0); }} placeholder="Search student name or ID" />
      <Chips wrap={false} value={statusFilter} onChange={(v) => { setStatusFilter(v); setOffset(0); }}
        options={[{ k: 'all', l: 'All' }, { k: 'ongoing', l: 'Ongoing' }, { k: 'completed', l: 'Completed' }]} />
      <View style={{ height: 14 }} />
      {loading && !data ? <Notice tone="warn" icon="clock">Loading OJT students…</Notice> : null}
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {!loading && !error && rows.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {rows.map((st, i) => (
            <Row key={st.id} avatar={st.name} title={st.name}
              sub={`${st.studentId} · ${st.program} · ${st.company}`}
              right={<Pill status={st.ojtStatus} />}
              last={i === rows.length - 1}
              onPress={() => openStudent(st)} />
          ))}
        </Card>
      ) : null}
      {!loading && !error && !rows.length ? <Empty icon="users" title="No students found" text="Try another search or OJT status filter." /> : null}
      {data && !error ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 12 }}>
          <Btn small variant="ghost" label="Previous" disabled={offset === 0 || loading} onPress={() => setOffset((v) => Math.max(0, v - PAGE_SIZE))} />
          <Text style={[s.muted, { alignSelf: 'center' }]}>Page {Math.floor(offset / PAGE_SIZE) + 1}</Text>
          <Btn small variant="ghost" label="Next" disabled={!data.hasMore || loading} onPress={() => setOffset((v) => v + PAGE_SIZE)} />
        </View>
      ) : null}
      {dtr ? (
        <Sheet title="Daily Time Record" onClose={() => setDtr(null)}
          footer={dtr.data ? <Btn icon="download" label="Download DTR PDF" disabled={!dtr.data.days?.length} onPress={openCustomize} /> : null}>
          <Text style={s.h2}>{dtr.student.name}</Text>
          <Text style={[s.muted, { marginBottom: 12 }]}>{dtr.student.studentId} · {dtr.student.program} · {dtr.student.company}</Text>
          {dtr.loading ? <Notice tone="warn" icon="clock">Loading Daily Time Record…</Notice> : null}
          {dtr.error ? <Notice tone="bad" icon="alert-circle">{dtr.error}</Notice> : null}
          {dtr.data ? (
            <>
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
                <Card style={{ flex: 1, marginBottom: 0 }}>
                  <Text style={s.muted}>Attendance days</Text>
                  <Text style={s.stat}>{dtr.data.totalDays}</Text>
                </Card>
                <Card style={{ flex: 1, marginBottom: 0 }}>
                  <Text style={s.muted}>Total recorded hours</Text>
                  <Text style={s.stat}>{dtr.data.totalHours.toFixed(2)}h</Text>
                </Card>
              </View>
              {dtr.data.days.length ? dtr.data.days.map((d) => (
                <Card key={d.id} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={s.h2}>{d.date}</Text>
                    <Text style={{ color: C.navy, fontWeight: '700', fontSize: 13.5 }}>{d.hours.toFixed(2)}h</Text>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 6 }}>
                    <View style={{ minWidth: '45%', flex: 1 }}>
                      <Text style={{ color: C.muted, fontSize: 11, fontWeight: '600' }}>AM In</Text>
                      <Text style={{ color: C.ink, fontSize: 13, fontWeight: '600', marginTop: 2 }}>{d.amIn || '—'}</Text>
                    </View>
                    <View style={{ minWidth: '45%', flex: 1 }}>
                      <Text style={{ color: C.muted, fontSize: 11, fontWeight: '600' }}>AM Out</Text>
                      <Text style={{ color: C.ink, fontSize: 13, fontWeight: '600', marginTop: 2 }}>{d.amOut || '—'}</Text>
                    </View>
                    <View style={{ minWidth: '45%', flex: 1 }}>
                      <Text style={{ color: C.muted, fontSize: 11, fontWeight: '600' }}>PM In</Text>
                      <Text style={{ color: C.ink, fontSize: 13, fontWeight: '600', marginTop: 2 }}>{d.pmIn || '—'}</Text>
                    </View>
                    <View style={{ minWidth: '45%', flex: 1 }}>
                      <Text style={{ color: C.muted, fontSize: 11, fontWeight: '600' }}>PM Out</Text>
                      <Text style={{ color: C.ink, fontSize: 13, fontWeight: '600', marginTop: 2 }}>{d.pmOut || '—'}</Text>
                    </View>
                  </View>
                  <Text style={{ color: C.muted, fontSize: 11, fontWeight: '600', marginTop: 2 }}>Remarks</Text>
                  <Text style={[s.muted, { marginTop: 2 }]}>{d.remarks || '—'}</Text>
                </Card>
              )) : <Empty icon="clock" title="No DTR records" text="No attendance days recorded for this placement yet." />}
            </>
          ) : null}
        </Sheet>
      ) : null}
      {customizeDtr ? (
        <DtrCustomizeSheet
          student={customizeDtr.student}
          days={customizeDtr.days}
          onClose={() => setCustomizeDtr(null)}
          onDownloaded={(msg) => notify(msg)}
          onError={(msg) => notify(msg, 'bad')}
        />
      ) : null}
    </Screen>
  );
}
