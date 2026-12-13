import React from 'react';
import { Text } from 'react-native';
import { Card, Row, SectionTitle, Screen, BalanceCard, Cap, MiniGrid, GoalCard, Notice } from '../../components/index';
import { C } from '../../theme/index';
import { useApp, usePersist } from '../../context/AppContext';
import { pctOf } from '../../utils/format';

export function SupHome() {
  const { nav, store } = useApp();
  const [rec] = usePersist('attRec', {});
  const live = store.liveDashboard?.role === 'company' ? store.liveDashboard : null;
  const workspaceStatus = store.workspaceStatus || 'loading';
  if (!live) return <Screen title="Dashboard"><Notice tone={workspaceStatus === 'error' ? 'bad' : 'warn'} icon={workspaceStatus === 'error' ? 'alert-circle' : 'clock'}>{workspaceStatus === 'error' ? store.workspaceError : 'Loading the official company workspace…'}</Notice></Screen>;
  const liveTrainees = live.trainees_progress || [];
  const active = liveTrainees.filter((t) => t.ojt_status === 'ongoing');
  const eligible = Number(live.stats?.eligible_certificates ?? liveTrainees.filter((t) => Number(t.rendered_hours) >= Number(t.required_hours)).length);
  const pendingEv = Number(live.stats?.pending_evaluations ?? 0);
  const recorded = active.filter((t) => rec[t.id] && rec[t.id].am && rec[t.id].pm).length;
  return (
    <Screen title="Dashboard">
      <BalanceCard caption={live.company_name || 'Company trainees'} label="Active trainees" value={active.length} unit={`of ${Number(live.stats?.assigned_trainees ?? liveTrainees.length)} assigned`} buttonLabel="Record attendance" icon="clock" onPress={() => nav.go('trainees', { openBulk: Date.now() })} />
      <Cap>Overview</Cap>
      <MiniGrid items={[
        { icon: 'star', title: 'Evaluations', sub: `${pendingEv} to complete`, onPress: () => nav.push('supEvals') },
        { icon: 'award', title: 'Certificates', sub: `${eligible} trainee${eligible === 1 ? '' : 's'} eligible`, onPress: () => nav.go('certs') },
      ]} />
      <GoalCard title={`Today's attendance · ${recorded} of ${active.length} recorded`} link="Record attendance" pct={pctOf(recorded, active.length)} onPress={() => nav.go('trainees', { openBulk: Date.now() })} />
      <SectionTitle title="Trainee progress" action="View all" onAction={() => nav.go('trainees')} />
      <Card>{liveTrainees.length ? liveTrainees.slice(0, 3).map((t, i, a) => {
        const rendered = Number(t.rendered_hours ?? t.rendered);
        const required = Number(t.required_hours ?? t.required);
        const progress = Number(t.progress_pct ?? pctOf(rendered, required));
        return <Row key={t.student_id ?? t.id} avatar={t.name} title={t.name} sub={`${rendered}/${required} hrs`} last={i === a.length - 1} onPress={() => nav.go('trainees')} right={<Text style={{ color: C.navy, fontWeight: '700' }}>{progress}%</Text>} />;
      }) : <Row icon="users" title="No trainee progress records" sub="Official trainee progress will appear here." last />}</Card>
    </Screen>
  );
}
