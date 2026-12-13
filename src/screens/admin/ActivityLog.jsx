import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Card, Chips, Empty, Field, Notice, Row, SearchBar, Screen } from '../../components/index';
import { s } from '../../theme/index';
import { fetchAdminActivity } from '../../lib/admin';

const PAGE_SIZE = 30;
const roles = [
  { k: '', l: 'All roles' }, { k: 'student', l: 'Students' }, { k: 'coordinator', l: 'Coordinators' },
  { k: 'company', l: 'Companies' }, { k: 'admin', l: 'Admins' }, { k: 'system', l: 'System' },
];

function displayTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

export function ActivityLog() {
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [date, setDate] = useState('');
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const validDate = !date || /^\d{4}-\d{2}-\d{2}$/.test(date);

  useEffect(() => {
    if (!validDate) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      fetchAdminActivity({ search: q, role, date: date || null, offset, limit: PAGE_SIZE })
        .then((result) => { if (active) { setData(result); setError(''); } })
        .catch((cause) => { if (active) setError(cause.message || 'Could not load the administrator audit log.'); })
        .finally(() => { if (active) setLoading(false); });
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [q, role, date, offset, validDate]);

  const changeSearch = (value) => { setQ(value); setOffset(0); };
  const changeRole = (value) => { setRole(value); setOffset(0); };
  const changeDate = (value) => { setDate(value); setOffset(0); };
  const rows = data?.rows || [];
  return (
    <Screen title="Activity log" back>
      <Text style={s.h1}>Activity log</Text>
      <Notice icon="shield">Official server-recorded audit events. Export is unavailable until a protected export workflow is implemented.</Notice>
      <SearchBar value={q} onChange={changeSearch} placeholder="Search activity" />
      <Text style={s.label}>Actor role</Text>
      <Chips wrap={false} value={role} onChange={changeRole} options={roles} />
      <View style={{ height: 12 }} />
      <Field label="Date (optional)" value={date} onChangeText={changeDate} hint="YYYY-MM-DD" error={validDate ? '' : 'Use YYYY-MM-DD.'} />
      {loading && !data ? <Notice tone="warn" icon="clock">Loading official activity…</Notice> : null}
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {!loading && !error && rows.length ? <Card>{rows.map((row, index) => (
        <Row key={row.id} icon="activity" title={row.action || 'Activity'} sub={`${row.actor_name || 'System'} · ${row.actor_role || 'system'} · ${displayTime(row.created_at)}${row.details ? `\n${row.details}` : ''}`} last={index === rows.length - 1} />
      ))}</Card> : null}
      {!loading && !error && !rows.length ? <Empty icon="activity" title="No matching activity" text="Try another search, role or date." /> : null}
      {data && !error ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 12 }}>
        <Btn small variant="ghost" label="Previous" disabled={offset === 0 || loading} onPress={() => setOffset((value) => Math.max(0, value - PAGE_SIZE))} />
        <Text style={[s.muted, { alignSelf: 'center' }]}>Page {Math.floor(offset / PAGE_SIZE) + 1}</Text>
        <Btn small variant="ghost" label="Next" disabled={!data.hasMore || loading} onPress={() => setOffset((value) => value + PAGE_SIZE)} />
      </View> : null}
    </Screen>
  );
}
