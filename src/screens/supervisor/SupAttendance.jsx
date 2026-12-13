import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Avatar, Btn, Card, Chips, DtrCustomizeSheet, Empty, Icon, Pill, Screen, Sheet, Tap } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../lib/supabase';

export function SupAttendance() {
  const { notify } = useApp();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [trainees, setTrainees] = useState(null);
  const [error, setError] = useState('');
  const [dtr, setDtr] = useState(null);
  const [customizeDtr, setCustomizeDtr] = useState(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data, error: rpcErr } = await supabase.rpc('mobile_company_trainees');
      if (rpcErr) throw new Error(rpcErr.message);
      setTrainees((Array.isArray(data) ? data : []).map((r) => ({
        id: r.student_id,
        placementId: r.placement_id,
        studentIdNo: r.student_id_no || String(r.student_id),
        name: r.student_name || 'Trainee',
        program: r.program_code || '',
        rendered: Number(r.rendered_hours || 0),
        required: Number(r.required_hours || 486),
        active: r.placement_status === 'active',
        completed: r.ojt_status === 'completed' || Number(r.rendered_hours || 0) >= Number(r.required_hours || 486),
      })));
      setError('');
    } catch (cause) {
      setTrainees([]);
      setError(cause.message || 'Could not load trainees.');
    }
  }, []);

  useEffect(() => { Promise.resolve().then(load); }, [load]);

  const source = useMemo(() => trainees || [], [trainees]);
  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return source.filter((t) => {
      if (filter === 'active' && !t.active) return false;
      if (filter === 'completed' && !t.completed) return false;
      if (filter === 'inactive' && t.active) return false;
      if (!query) return true;
      return `${t.name} ${t.studentIdNo} ${t.program}`.toLowerCase().includes(query);
    });
  }, [source, q, filter]);

  const openStudent = async (student) => {
    setDtr({ student, loading: true, error: '', data: null });
    try {
      const { data, error: rpcErr } = await supabase.rpc('mobile_company_trainee_dtr', {
        p_placement_id: Number(student.placementId),
      });
      if (rpcErr) throw new Error(rpcErr.message);
      setDtr({ student, loading: false, error: '', data });
    } catch (cause) {
      setDtr({ student, loading: false, error: cause.message || 'Could not load DTR records.', data: null });
    }
  };

  const openCustomize = () => {
    if (!dtr?.data?.records?.length) return;
    const mappedRecords = dtr.data.records.map((r) => ({
      ...r,
      amIn: r.am_in || r.amIn || '',
      amOut: r.am_out || r.amOut || '',
      pmIn: r.pm_in || r.pmIn || '',
      pmOut: r.pm_out || r.pmOut || '',
    }));
    setCustomizeDtr({
      student: dtr.data.student || dtr.student,
      days: mappedRecords,
    });
    setDtr(null);
  };

  return (
    <Screen title="Attendance">
      <Text style={s.h1}>Attendance</Text>
      <View style={[s.input, { marginBottom: 12, gap: 8 }]}>
        <Icon name="search" size={16} color={C.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search trainees..."
          placeholderTextColor={C.muted}
          style={{ flex: 1, color: C.text, paddingVertical: 0 }}
        />
      </View>
      <Chips
        value={filter}
        onChange={setFilter}
        options={[
          { k: 'all', l: `All (${source.length})` },
          { k: 'active', l: `Active (${source.filter((t) => t.active).length})` },
          { k: 'completed', l: `Completed (${source.filter((t) => t.completed).length})` },
          { k: 'inactive', l: `No Placement (${source.filter((t) => !t.active).length})` },
        ]}
      />
      <View style={{ height: 10 }} />
      {trainees === null ? <Text style={s.muted}>Loading trainees…</Text> : null}
      {error ? <Text style={[s.err, { marginBottom: 10 }]}>⚠ {error}</Text> : null}
      {rows.length ? rows.map((t) => (
        <Tap key={t.id} label={t.name} onPress={() => openStudent(t)} style={s.card}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Avatar name={t.name} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>{t.name}</Text>
              <Text style={s.muted}>{t.studentIdNo} · {t.program} · {t.rendered} / {t.required} hrs</Text>
            </View>
            <Pill status={t.completed ? 'approved' : t.active ? 'active' : 'inactive'} label={t.completed ? 'Completed' : t.active ? 'Active' : 'Inactive'} />
          </View>
        </Tap>
      )) : trainees !== null ? <Empty icon="clock" title="No trainees found" /> : null}

      {dtr ? (
        <Sheet
          title="Daily Time Record (DTR)"
          onClose={() => setDtr(null)}
          footer={
            <Btn
              icon="download"
              label="Download DTR PDF"
              disabled={dtr.loading || !dtr.data?.records?.length}
              onPress={openCustomize}
            />
          }
        >
          <Card style={{ marginBottom: 12 }}>
            <Text style={s.h2}>{dtr.student.name}</Text>
            <Text style={s.muted}>{dtr.student.studentIdNo} · {dtr.student.program}</Text>
            {dtr.data ? (
              <Text style={{ marginTop: 6, fontWeight: '700', color: C.navy }}>
                {dtr.data.records?.length || 0} day(s) · {dtr.data.total_hours ?? dtr.student.rendered} hrs recorded
              </Text>
            ) : null}
          </Card>
          {dtr.loading ? <Text style={s.muted}>Loading full attendance…</Text> : null}
          {dtr.error ? <Text style={[s.err, { marginBottom: 10 }]}>⚠ {dtr.error}</Text> : null}
          {!dtr.loading && !dtr.error && (!dtr.data?.records?.length) ? (
            <Text style={s.muted}>No attendance records found for this trainee.</Text>
          ) : null}
          {(dtr.data?.records || []).map((r, idx) => (
            <Card key={`${r.date || 'd'}-${idx}`} style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <Text style={s.rowTitle}>{r.date}</Text>
                <Pill status={r.status === 'absent' ? 'rejected' : 'approved'} label={r.status || 'Present'} />
              </View>
              <Text style={s.muted}>AM: {r.am_in || '—'} – {r.am_out || '—'} · PM: {r.pm_in || '—'} – {r.pm_out || '—'}</Text>
              <Text style={[s.muted, { marginTop: 2 }]}>Hours: {r.hours ?? '—'} · Remarks: {r.remarks || '—'}</Text>
            </Card>
          ))}
          <View style={{ height: 10 }} />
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
