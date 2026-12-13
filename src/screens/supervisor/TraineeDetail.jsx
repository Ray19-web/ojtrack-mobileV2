import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Avatar, Pill, SegBar, Card, KV, Row, SectionTitle, Screen } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { pctOf } from '../../utils/format';
import { openMessageThread } from '../../lib/messages';
import { supabase } from '../../lib/supabase';

export function TraineeDetail({ params }) {
  const { nav, notify } = useApp();
  const [msgBusy, setMsgBusy] = useState(false);
  const [attBusy, setAttBusy] = useState(false);
  const [confirmAtt, setConfirmAtt] = useState(false);
  const [detail, setDetail] = useState(null);
  const t = params.t;

  const loadDetail = React.useCallback(() => {
    const pid = Number(t.placementId || t.placement_id || 0);
    if (!pid || !supabase) return;
    supabase
      .rpc('mobile_company_trainee_detail', { p_placement_id: pid })
      .then(({ data, error }) => {
        if (!error && data) setDetail(data);
      })
      .catch(() => {});
  }, [t.placementId, t.placement_id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const isPm = now.getHours() >= 12;
  const todayRec = (detail?.attendance || []).find((d) => String(d.date).slice(0, 10) === todayIso);
  const sessionDoneToday = Boolean(
    todayRec && (isPm ? (todayRec.pm_in && todayRec.pm_out) : (todayRec.am_in && todayRec.am_out)),
  );
  const messageTrainee = async () => {
    const uid = Number(t.user_id || t.userId || 0);
    if (!uid) {
      notify('Trainee user account not found.');
      return;
    }
    setMsgBusy(true);
    try {
      const result = await openMessageThread({ type: 'direct', name: t.name, participantIds: [uid] });
      nav.push('chat', { convo: { id: result.thread_id, name: t.name, type: 'direct', last: '', time: '' } });
    } catch (cause) {
      notify(cause.message || 'Could not open message thread.');
    } finally {
      setMsgBusy(false);
    }
  };
  const recordTraineeAttendance = async () => {
    if (!confirmAtt) {
      setConfirmAtt(true);
      return;
    }
    const pid = Number(t.placementId || t.placement_id || 0);
    if (!pid) {
      notify('No active placement found for this trainee.');
      setConfirmAtt(false);
      return;
    }
    setAttBusy(true);
    try {
      const { error } = await supabase.rpc('mobile_company_bulk_punch', { p_placement_ids: [pid] });
      if (error) throw new Error(error.message);
      setConfirmAtt(false);
      loadDetail();
      notify(`Time In / Time Out recorded for ${t.name}.`);
    } catch (cause) {
      notify(cause.message || 'Could not record attendance.');
    } finally {
      setAttBusy(false);
    }
  };
  return (
    <Screen title="Trainee" back>
      <View style={{ alignItems: 'center', marginBottom: 16 }}><Avatar name={t.name} size={72} /><Text style={[s.h1, { marginTop: 10, marginBottom: 2 }]}>{t.name}</Text><Text style={s.muted}>{t.id} · {t.program}</Text></View>
      <View style={s.hero}><View style={s.panel}>
        <Text style={s.muted}>OJT progress</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginVertical: 8 }}><Text style={s.big}>{pctOf(t.rendered, t.required)}%</Text><Text style={[s.muted, { marginBottom: 9 }]}>{t.rendered}/{t.required} hrs</Text></View>
        <SegBar pct={pctOf(t.rendered, t.required)} />
      </View></View>
      <Card><KV k="Placement" right={<Pill status={t.active ? 'active' : 'inactive'} label={t.active ? 'Active' : 'Not active'} />} /><KV k="Evaluation" right={<Pill status={t.evalDone ? 'completed' : 'pending'} label={t.evalDone ? 'Completed' : 'Pending'} />} last /></Card>
      <SectionTitle title="Recent attendance" />
      <Card>
        {detail === null ? (
          <Text style={s.muted}>Loading attendance…</Text>
        ) : detail.attendance?.length ? detail.attendance.map((d, i, a) => (
          <View key={d.date || i} style={{ paddingVertical: 10, borderBottomWidth: i === a.length - 1 ? 0 : 1, borderBottomColor: C.border }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <Text style={s.rowTitle}>{d.label || d.date}</Text>
              <Pill status={d.status === 'absent' ? 'rejected' : 'approved'} label={d.status ? (d.status.charAt(0).toUpperCase() + d.status.slice(1)) : 'Present'} />
            </View>
            <Text style={s.muted}>
              AM: {d.am_in || '—'} – {d.am_out || '—'} · PM: {d.pm_in || '—'} – {d.pm_out || '—'}
            </Text>
            <Text style={[s.muted, { marginTop: 2 }]}>
              Hours: {d.hours ? `${d.hours} hrs` : '—'} · Remarks: {d.remarks || '—'}
            </Text>
          </View>
        )) : (
          <Text style={s.muted}>No attendance records yet.</Text>
        )}
      </Card>
      <SectionTitle title="Submitted reports" />
      <Card>
        {detail?.reports?.length ? detail.reports.map((r, i, a) => (
          <Row
            key={r.id || i}
            title={r.title || 'Report'}
            sub={r.submitted_at ? `Submitted ${String(r.submitted_at).slice(0, 10)}` : 'Submitted'}
            right={<Pill status={r.status === 'approved' ? 'approved' : r.status === 'returned' ? 'rejected' : 'pending'} label={r.status === 'approved' ? 'Approved' : r.status === 'returned' ? 'Returned' : 'For Review'} />}
            last={i === a.length - 1}
          />
        )) : (
          <Text style={s.muted}>No submitted reports yet.</Text>
        )}
      </Card>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn style={{ flex: 1 }} variant="ghost" label={msgBusy ? 'Opening…' : 'Message'} icon="message-circle" disabled={msgBusy} onPress={messageTrainee} />
        <Btn style={{ flex: 1 }} label={attBusy ? 'Recording…' : sessionDoneToday ? 'Recorded today' : confirmAtt ? 'Confirm Time In/Out' : 'Record attendance'} icon="clock" disabled={!t.active || attBusy || sessionDoneToday} onPress={recordTraineeAttendance} />
      </View>
    </Screen>
  );
}
