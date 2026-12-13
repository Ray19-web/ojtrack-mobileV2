import React, { useEffect, useMemo, useState } from 'react';
import { View, Text } from 'react-native';
import { Icon, Tap, Avatar, Pill, SegBar, Chips, SearchBar, Empty, Pager, Screen, Notice } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { fetchCoordinatorStudentsWorkspace } from '../../lib/coordinator';
import { pctOf } from '../../utils/format';

const STATUS_OPTIONS = [
  { k: 'all', l: 'All' },
  { k: 'pending', l: 'Pending' },
  { k: 'not_started', l: 'Not Started' },
  { k: 'ongoing', l: 'Ongoing' },
  { k: 'completed', l: 'Completed' },
  { k: 'on_hold', l: 'On Hold' },
  { k: 'withdrawn', l: 'Withdrawn' },
];

export function CoordStudents() {
  const { nav, store } = useApp();
  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [f, setF] = useState('all');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setLoading(true);
      fetchCoordinatorStudentsWorkspace()
        .then((res) => { if (active) { setWorkspace(res); setError(''); } })
        .catch((cause) => { if (active) setError(cause.message || 'Could not load your students.'); })
        .finally(() => { if (active) setLoading(false); });
    });
    return () => { active = false; };
  }, [store.refreshTick]);

  const rows = useMemo(() => {
    const list = workspace?.students || [];
    const needle = q.trim().toLowerCase();
    return list
      .filter((x) => (f === 'all' || x.status === f) && (!needle || `${x.name} ${x.studentId} ${x.company} ${x.program}`.toLowerCase().includes(needle)))
      .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : pctOf(b.rendered, b.required) - pctOf(a.rendered, a.required)));
  }, [workspace, q, f, sort]);

  const size = 6;
  const updateQuery = (next) => { setQ(next); setPage(0); };
  const updateFilter = (next) => { setF(next); setPage(0); };
  const toggleSort = () => { setSort((current) => current === 'name' ? 'progress' : 'name'); setPage(0); };

  return (
    <Screen title="My Students">
      <SearchBar value={q} onChange={updateQuery} placeholder="Search name or ID..." />
      <Chips wrap={false} value={f} onChange={updateFilter} options={STATUS_OPTIONS} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 }}>
        <Text style={s.muted}>{rows.length} student{rows.length === 1 ? '' : 's'}</Text>
        <Tap label="Toggle sort" onPress={toggleSort} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <Icon name="sliders" size={14} color={C.muted} />
          <Text style={s.muted}>Sort: {sort === 'name' ? 'Name' : 'Progress'}</Text>
        </Tap>
      </View>
      {loading && !workspace ? <Notice tone="warn" icon="clock">Loading your students…</Notice> : null}
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {workspace && !error && rows.length ? rows.slice(page * size, page * size + size).map((x) => (
        <Tap
          key={x.enrollmentId || x.id}
          label={x.name}
          onPress={() => nav.push('studentProfile', { student: x, companies: workspace.availableCompanies || [] })}
          style={s.card}
        >
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 12 }}>
            <Avatar name={x.name} size={42} />
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>{x.name}</Text>
              <Text style={s.muted}>{x.studentId} · {x.program} · {x.company || 'No placement yet'}</Text>
            </View>
            <Pill status={x.status} />
          </View>
          <SegBar pct={pctOf(x.rendered, x.required)} ticks={30} height={10} />
          <Text style={[s.muted, { marginTop: 6 }]}>{x.rendered} / {x.required} hrs ({pctOf(x.rendered, x.required)}%)</Text>
        </Tap>
      )) : workspace && !error ? <Empty icon="users" title="No students found" text="Try a different search or status filter." /> : null}
      <Pager page={page} total={rows.length} size={size} onPage={setPage} />
    </Screen>
  );
}
