import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput } from 'react-native';
import { Tap, Avatar, Pill, SegBar, Empty, Screen, Chips, Btn, Sheet, Icon, Card } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { pctOf } from '../../utils/format';
import { supabase } from '../../lib/supabase';

export function SupTrainees() {
  const { nav, notify } = useApp();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [live, setLive] = useState(null);
  const [error, setError] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkClosedKey, setBulkClosedKey] = useState(null);
  const isBulkOpen = bulkOpen || (Boolean(nav.params?.openBulk) && bulkClosedKey !== nav.params?.openBulk);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data, error: rpcErr } = await supabase.rpc('mobile_company_trainees');
      if (rpcErr) throw new Error(rpcErr.message);
      setLive((Array.isArray(data) ? data : []).map((r) => ({
        id: r.student_id_no || String(r.student_id),
        studentId: r.student_id,
        placementId: r.placement_id,
        userId: r.user_id,
        name: r.student_name || 'Trainee',
        program: r.program_code || '',
        rendered: Number(r.rendered_hours || 0),
        required: Number(r.required_hours || 486),
        active: r.placement_status === 'active',
        completed: r.ojt_status === 'completed' || Number(r.rendered_hours || 0) >= Number(r.required_hours || 486),
        evalDone: Boolean(r.eval_done),
      })));
      setError('');
    } catch (cause) {
      setLive([]);
      setError(cause.message || 'Could not load trainees.');
    }
  }, []);

  useEffect(() => { Promise.resolve().then(refresh); }, [refresh]);

  const source = useMemo(() => live || [], [live]);
  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return source.filter((t) => {
      if (filter === 'active' && !t.active) return false;
      if (filter === 'inactive' && t.active) return false;
      if (filter === 'completed' && !t.completed) return false;
      if (!query) return true;
      return `${t.name} ${t.id} ${t.program}`.toLowerCase().includes(query);
    });
  }, [source, q, filter]);

  return (
    <Screen title="Trainees">
      <View style={[s.input, { marginBottom: 12, gap: 8 }]}>
        <Icon name="search" size={16} color={C.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search trainees"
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
          { k: 'inactive', l: `No Placement (${source.filter((t) => !t.active).length})` },
          { k: 'completed', l: `Completed (${source.filter((t) => t.completed).length})` },
        ]}
      />
      <View style={{ height: 10 }} />
      <Btn icon="clock" label="Time In / Time Out" onPress={() => setBulkOpen(true)} style={{ marginBottom: 12 }} />
      {live === null ? <Text style={s.muted}>Loading trainees…</Text> : null}
      {error ? <Text style={[s.err, { marginBottom: 10 }]}>⚠ {error}</Text> : null}
      {rows.length ? rows.map((t) => (
        <Tap key={t.id} label={t.name} onPress={() => nav.push('trainee', { t })} style={s.card}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 12 }}>
            <Avatar name={t.name} size={42} />
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>{t.name}</Text>
              <Text style={s.muted}>{t.id} · {t.program}</Text>
            </View>
            <Pill status={t.completed ? 'approved' : t.active ? 'active' : 'inactive'} label={t.completed ? 'Completed' : t.active ? 'Active placement' : 'No active placement'} />
          </View>
          <SegBar pct={pctOf(t.rendered, t.required)} ticks={30} height={10} />
          <Text style={[s.muted, { marginTop: 6 }]}>{t.rendered} / {t.required} hrs</Text>
        </Tap>
      )) : <Empty icon="users" title="No trainees found" />}
      {isBulkOpen ? (
        <BulkTimeSheet
          trainees={source}
          onClose={() => { setBulkOpen(false); setBulkClosedKey(nav.params?.openBulk || null); }}
          onRecorded={async (msg) => {
            await refresh();
            notify(msg || 'Attendance recorded.');
          }}
        />
      ) : null}
    </Screen>
  );
}

function BulkTimeSheet({ trainees, onClose, onRecorded }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const now = new Date();
  const isAfternoon = now.getHours() >= 12;
  const sessionLabel = isAfternoon
    ? "Auto-detected: Afternoon session, based on each trainee's existing records"
    : "Auto-detected: Morning session, based on each trainee's existing records";

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? trainees.filter((t) => `${t.name} ${t.id}`.toLowerCase().includes(q)) : trainees;
  }, [trainees, search]);

  const selectableVisible = useMemo(
    () => visible.filter((t) => t.active && !t.completed && t.placementId),
    [visible],
  );

  const toggle = (pid) => {
    setError('');
    setSelected((prev) => (prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]));
  };

  const recordNow = async () => {
    if (!selected.length) return setError('Select at least one active trainee.');
    setBusy(true);
    setError('');
    try {
      const { data, error: rpcErr } = await supabase.rpc('mobile_company_bulk_punch', {
        p_placement_ids: selected.map(Number),
      });
      if (rpcErr) throw new Error(rpcErr.message);
      await onRecorded?.(`Recorded time for ${data?.recorded ?? selected.length} trainee(s).`);
      onClose();
    } catch (cause) {
      setError(cause.message || 'Could not record attendance.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      title="Bulk Time In / Time Out"
      onClose={onClose}
      footer={<Btn label={busy ? 'Recording…' : 'Record Now'} disabled={busy} onPress={recordNow} />}
    >
      <Text style={[s.muted, { marginBottom: 10 }]}>
        Records the current time for the selected trainees — {now.toLocaleString()}
      </Text>
      <Text style={s.label}>SESSION (AUTO-DETECTED — READ ONLY)</Text>
      <Card style={{ marginBottom: 6 }}>
        <Text style={{ color: C.text, fontSize: 13 }}>{sessionLabel}</Text>
      </Card>
      <Text style={[s.muted, { marginBottom: 12 }]}>
        For each trainee: first punch is Time In; second is Time Out. AM and PM are separate.
      </Text>

      {error ? <Text style={[s.err, { marginBottom: 10 }]}>⚠ {error}</Text> : null}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <Text style={s.label}>TRAINEES ({selected.length} selected · {visible.length} shown)</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Tap onPress={() => setSelected(selectableVisible.map((t) => t.placementId))}>
            <Text style={{ color: C.navy, fontWeight: '700', fontSize: 12 }}>Select visible</Text>
          </Tap>
          <Tap onPress={() => setSelected([])}>
            <Text style={{ color: C.muted, fontWeight: '600', fontSize: 12 }}>Clear selection</Text>
          </Tap>
        </View>
      </View>

      <View style={[s.input, { marginBottom: 10 }]}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search trainees by name or ID..."
          placeholderTextColor={C.muted}
          style={{ flex: 1, color: C.text, paddingVertical: 0 }}
        />
      </View>

      {visible.map((t) => {
        const disabled = !t.active || t.completed || !t.placementId;
        const on = t.placementId && selected.includes(t.placementId);
        return (
          <Tap
            key={t.id}
            disabled={disabled}
            onPress={() => toggle(t.placementId)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingVertical: 10,
              borderBottomWidth: 1,
              borderBottomColor: C.border,
              opacity: disabled ? 0.5 : 1,
            }}
          >
            <Icon name={on ? 'check-square' : 'square'} size={18} color={on ? C.navy : C.muted} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontWeight: '600' }}>{t.name}</Text>
              <Text style={s.muted}>{t.id}{t.completed ? ' · OJT completed' : !t.active ? ' · No active placement' : ''}</Text>
            </View>
          </Tap>
        );
      })}
      <View style={{ height: 10 }} />
    </Sheet>
  );
}
