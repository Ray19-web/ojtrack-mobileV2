import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Card, DtrCustomizeSheet, Empty, Notice, Screen, SectionTitle } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { fetchAttendanceWorkspace } from '../../lib/supabase';
import { computeDtrPeriod, formatDtrTime } from '../../utils/dtrPdf';

export function StudentAttendance() {
  const { session, store, notify } = useApp();
  const [live, setLive] = useState(null);
  const [error, setError] = useState('');
  const [customizeOpen, setCustomizeOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAttendanceWorkspace()
      .then((data) => { if (active) setLive(data); })
      .catch((cause) => { if (active) setError(cause.message || 'Could not load attendance.'); });
    return () => { active = false; };
  }, []);

  if (!live && !error) return <Screen title="Attendance"><Notice tone="warn" icon="clock">Loading your official attendance…</Notice></Screen>;
  if (!live) return <Screen title="Attendance"><Notice tone="bad" icon="alert-circle">{error}</Notice></Screen>;

  const days = (live.records || []).map((d) => ({
    date: String(d.date || '').slice(0, 10),
    amIn: formatDtrTime(d.morning_in || d.am_in),
    amOut: formatDtrTime(d.morning_out || d.am_out),
    pmIn: formatDtrTime(d.afternoon_in || d.pm_in),
    pmOut: formatDtrTime(d.afternoon_out || d.pm_out),
    hours: Number(d.hours_rendered ?? (d.credited_minutes != null ? Number(d.credited_minutes) / 60 : 0)),
    remarks: d.remarks || 'Company-recorded attendance.',
  }));

  const total = Number(live.summary?.period_hours ?? days.reduce((a, d) => a + d.hours, 0));
  const rendered = Number(live.summary?.rendered_hours ?? total);
  const required = Number(live.summary?.required_hours ?? store.liveProfile?.required_hours ?? 0);
  const periodLabel = computeDtrPeriod(days);

  const studentInfo = {
    id: session?.id,
    studentId: store.liveProfile?.student_id_no || session?.student_id_no || session?.id || 'student',
    name: store.liveProfile?.name || session?.name || 'Student',
    company: store.liveProfile?.company_name || live.company_name || 'Unassigned',
    supervisor: store.liveProfile?.supervisor_name || live.supervisor_name || '',
  };

  return (
    <Screen title="Attendance">
      <Text style={s.h1}>Attendance</Text>
      <View style={s.hero}>
        <View style={s.heroPill}><Text style={s.heroPillTx}>{periodLabel}</Text></View>
        <View style={[s.panel, { marginTop: 14 }]}>
          <Text style={s.muted}>Official credited hours</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 6 }}>
            <Text style={s.big}>{total}</Text>
            <Text style={[s.muted, { marginBottom: 9 }]}>hrs this period</Text>
          </View>
          <Text style={s.muted}>Total to date: {rendered} / {required} hrs</Text>
        </View>
      </View>
      <Notice icon="info">Attendance is recorded by your company supervisor and is the only source of official hours.</Notice>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
        <SectionTitle title="Daily time record" />
      </View>

      {days.length ? days.map((d, idx) => (
        <Card key={`${d.date}-${idx}`} style={{ marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text style={s.h2}>{d.date}</Text>
            <Text style={{ color: C.navy, fontWeight: '700', fontSize: 13.5 }}>{d.hours.toFixed(2)}h</Text>
          </View>
          <Text style={s.muted}>AM: {d.amIn} – {d.amOut}  ·  PM: {d.pmIn} – {d.pmOut}</Text>
          {d.remarks ? <Text style={[s.muted, { marginTop: 4 }]}>{d.remarks}</Text> : null}
        </Card>
      )) : (
        <Empty icon="clock" title="No attendance records" text="Attendance days will appear here once recorded by your company supervisor." />
      )}

      <View style={{ marginTop: 6, marginBottom: 12 }}>
        <Btn
          icon="download"
          label="Download DTR PDF"
          disabled={!days.length}
          onPress={() => setCustomizeOpen(true)}
        />
      </View>

      {customizeOpen ? (
        <DtrCustomizeSheet
          student={studentInfo}
          days={days}
          onClose={() => setCustomizeOpen(false)}
          onDownloaded={(msg) => notify(msg)}
          onError={(msg) => notify(msg, 'bad')}
        />
      ) : null}
    </Screen>
  );
}
