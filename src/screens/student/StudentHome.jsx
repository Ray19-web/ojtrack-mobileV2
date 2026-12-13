import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { Card, Screen, BalanceCard, Cap, MiniGrid, GoalCard, Notice } from '../../components/index';
import { useApp } from '../../context/AppContext';
import { STUDENT } from '../../data/student';
import { pctOf } from '../../utils/format';
import { fetchJournalWorkspace } from '../../lib/supabase';

export function StudentHome() {
  const { nav, store } = useApp();
  const [journalSummary, setJournalSummary] = useState(null);
  const st = STUDENT;
  useEffect(() => { let active = true; fetchJournalWorkspace().then((data) => { if (active) setJournalSummary(data.summary || {}); }).catch(() => { if (active) setJournalSummary({}); }); return () => { active = false; }; }, []);
  const live = store.liveDashboard?.role === 'student' ? store.liveDashboard : null;
  const workspaceStatus = store.workspaceStatus || 'loading';
  if (!live) return <Screen title="Dashboard"><Notice tone={workspaceStatus === 'error' ? 'bad' : 'warn'} icon={workspaceStatus === 'error' ? 'alert-circle' : 'clock'}>{workspaceStatus === 'error' ? store.workspaceError : 'Loading your official OJTRACK workspace…'}</Notice></Screen>;
  const rendered = Number(live.rendered_hours ?? 0);
  const required = Number(live.required_hours ?? 0);
  const pct = Number(live.progress_pct ?? pctOf(rendered, required));
  const pendJ = Number(journalSummary?.pending || 0);
  return (
    <Screen title="Dashboard">
      <BalanceCard caption={st.term} label="Official hours rendered" value={rendered} unit={`/ ${required} hrs`} buttonLabel="View attendance" icon="clock" onPress={() => nav.go('attendance')} />
      <Cap>Overview</Cap>
      <MiniGrid items={[
        { icon: 'check-square', title: 'Requirements', sub: 'View your official assignments', onPress: () => nav.go('tasks') },
        { icon: 'book-open', title: 'Journal', sub: journalSummary === null ? 'Loading official entries…' : pendJ ? `${pendJ} official entr${pendJ === 1 ? 'y' : 'ies'} under review` : 'View official entries', onPress: () => nav.go('journal') },
      ]} />
      <GoalCard title={`OJT progress · ${Math.max(0, Number(live?.remaining_hours ?? required - rendered))} hrs remaining`} link="Write today's journal" pct={pct} onPress={() => nav.go('journal')} />
      <Cap>Official records</Cap>
      <Card><Text style={{ color: '#6B7C93', fontSize: 13.5 }}>Requirements, attendance and journal pages load their own official records. Placeholder deadlines and placement details are no longer shown here.</Text></Card>
    </Screen>
  );
}
