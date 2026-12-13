import React from 'react';
import { Card, Row, SectionTitle, Screen, BalanceCard, Cap, MiniGrid, GoalCard, Notice } from '../../components/index';
import { useApp } from '../../context/AppContext';
import { pctOf } from '../../utils/format';

export function AdminHome() {
  const { nav, store } = useApp();
  const live = store.liveDashboard?.role === 'admin' ? store.liveDashboard : null;
  const workspaceStatus = store.workspaceStatus || 'loading';
  if (!live) return <Screen title="Dashboard"><Notice tone={workspaceStatus === 'error' ? 'bad' : 'warn'} icon={workspaceStatus === 'error' ? 'alert-circle' : 'clock'}>{workspaceStatus === 'error' ? store.workspaceError : 'Loading the official administrator workspace…'}</Notice></Screen>;
  const analytics = live?.admin_analytics;
  const status = analytics?.ojt_status_bars || live?.ojt_status_bars;
  const totalStudents = Number(status?.total_enrollments ?? status?.total_students ?? live.stats?.students ?? 0);
  const placements = Number(status?.ongoing ?? live.stats?.placed_students ?? 0);
  const activeAccounts = Number(live.stats?.active_accounts ?? 0);
  const activeCompanies = Number(live.stats?.active_companies ?? 0);
  const activity = (live?.recent_activity || []).slice(0, 4);
  return (
    <Screen title="Dashboard">
      <BalanceCard caption="Active academic term" label="Students placed" value={placements} unit={`of ${totalStudents}`} buttonLabel="Manage students" icon="users" onPress={() => nav.go('students')} />
      <Cap>Overview</Cap>
      <MiniGrid items={[
        { icon: 'user-check', title: 'Coordinators', sub: `${Number(live.stats?.active_coordinators ?? 0)} active`, onPress: () => nav.go('setup', { seg: 'coords' }) },
        { icon: 'briefcase', title: 'Companies', sub: `${activeCompanies} active partners`, onPress: () => nav.go('setup', { seg: 'companies' }) },
        { icon: 'shield', title: 'Accounts', sub: `${activeAccounts} active accounts`, onPress: () => nav.go('accounts') },
        { icon: 'layers', title: 'Programs', sub: `${Number(live.stats?.active_programs ?? 0)} active programs`, onPress: () => nav.go('setup', { seg: 'programs' }) },
      ]} />
      <GoalCard title="Placement rate this term" link="Open setup" pct={pctOf(placements, totalStudents)} onPress={() => nav.go('setup', { seg: 'terms' })} />
      <SectionTitle title="Recent activity" action="View log" onAction={() => nav.push('activity')} />
      <Card>{activity.length ? activity.map((a, i, arr) => <Row key={a.id} icon="activity" title={a.details || a.action} sub={`${a.actor} · ${a.created_at}`} last={i === arr.length - 1} />) : <Row icon="activity" title="No recent activity" sub="Official activity will appear here." last />}</Card>
    </Screen>
  );
}
