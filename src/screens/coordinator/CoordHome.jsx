import React from 'react';
import { Text } from 'react-native';
import { Card, Row, Screen, BalanceCard, Cap, MiniGrid, GoalCard, Notice } from '../../components/index';
import { C } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { pctOf } from '../../utils/format';

export function CoordHome() {
  const { nav, store } = useApp();
  const live = store.liveDashboard?.role === 'coordinator' ? store.liveDashboard : null;
  const workspaceStatus = store.workspaceStatus || 'loading';
  if (!live) return <Screen title="Dashboard"><Notice tone={workspaceStatus === 'error' ? 'bad' : 'warn'} icon={workspaceStatus === 'error' ? 'alert-circle' : 'clock'}>{workspaceStatus === 'error' ? store.workspaceError : 'Loading the official coordinator workspace…'}</Notice></Screen>;
  const liveStudents = live.student_hours || [];
  const placed = Number(live.stats?.placed_students ?? 0);
  const rendered = liveStudents.reduce((sum, student) => sum + Number(student.rendered_hours || 0), 0);
  const required = liveStudents.reduce((sum, student) => sum + Number(student.required_hours || 0), 0);
  const reviewCount = (key) => Number(live.stats?.[key] ?? 0);
  const behind = [...liveStudents].sort((a, b) => Number(a.progress_pct) - Number(b.progress_pct)).slice(0, 3);
  return (
    <Screen title="Dashboard">
      <BalanceCard caption={live.term_name || 'Active academic term'} label="Assigned students" value={Number(live.stats?.assigned_students ?? liveStudents.length)} unit={`${placed} placed`} buttonLabel="View students" icon="users" onPress={() => nav.go('students')} />
      <Cap>Needs your review</Cap>
      <MiniGrid items={[
        { icon: 'check-square', title: 'Requirements', sub: `${reviewCount('pending_requirements')} waiting for review`, onPress: () => nav.go('reviews') },
        { icon: 'file-text', title: 'Reports', sub: `${reviewCount('pending_reports')} waiting for review`, onPress: () => nav.go('reviews') },
        { icon: 'book-open', title: 'Journals', sub: `${reviewCount('pending_journals')} waiting for review`, onPress: () => nav.go('reviews') },
      ]} />
      <GoalCard title="Training hours completed by your students" link="View students" pct={pctOf(rendered, required)} onPress={() => nav.go('students')} />
      <Cap>Behind schedule</Cap>
      <Card>{behind.length ? behind.map((x, i, a) => {
          const renderedHours = Number(x.rendered_hours ?? x.rendered);
          const requiredHours = Number(x.required_hours ?? x.required);
          const progress = Number(x.progress_pct ?? pctOf(renderedHours, requiredHours));
          return <Row key={x.student_id ?? x.id} avatar={x.name} title={x.name} sub={`${renderedHours}/${requiredHours} hrs`} last={i === a.length - 1} onPress={() => nav.go('students')} right={<Text style={{ color: C.warn, fontWeight: '700' }}>{progress}%</Text>} />;
        }) : <Row icon="users" title="No student progress records" sub="Official progress will appear here." last />}</Card>
    </Screen>
  );
}
