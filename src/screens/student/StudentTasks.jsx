import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Icon, Tap, Pill, Card, Seg, Screen, Btn, SearchBar, Chips } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { fmt, isOverdue } from '../../utils/dates';
import { fetchStudentReports, fetchStudentRequirements } from '../../lib/requirements';

export function StudentTasks({ onboardingOnly = false }) {
  const { nav, session, signOut } = useApp();
  const [seg, setSeg] = useState(onboardingOnly ? 'onb' : 'req');
  const [liveRequirements, setLiveRequirements] = useState(null);
  const [requirementsError, setRequirementsError] = useState('');
  const [requirementsLoading, setRequirementsLoading] = useState(true);
  const [liveReports, setLiveReports] = useState(null);
  const [reportsError, setReportsError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const kindOf = { onb: 'requirement', req: 'requirement', rep: 'report' }[seg];
  useEffect(() => {
    let active = true;
    fetchStudentRequirements()
      .then((rows) => {
        if (active) setLiveRequirements(rows.map((row) => {
          const submissions = [...(row.submissions || [])].sort((a, b) => b.version_no - a.version_no);
          const latest = submissions[0];
          return {
            id: `requirement-${row.id}`,
            live: true,
            assignmentId: row.id,
            title: row.version?.definition?.title || 'Requirement',
            due: row.due_date,
            status: latest?.status === 'submitted' ? 'pending' : latest?.status || (row.status === 'assigned' ? 'draft' : row.status),
            info: row.assignment_note || row.version?.instructions || row.version?.description || '',
            remarks: latest?.review_notes || '',
            submissions,
          };
        }));
      })
      .catch((error) => { if (active) setRequirementsError(error.message || 'Could not load your requirements.'); })
      .finally(() => { if (active) setRequirementsLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    fetchStudentReports().then((rows) => { if (active) setLiveReports(rows.map((row) => { const submissions = [...(row.submissions || [])].sort((a, b) => b.version_no - a.version_no); const latest = submissions[0]; return { id: `report-${row.id}`, live: true, assignmentId: row.id, title: row.version?.template?.title || 'Report', due: row.due_date, status: latest?.status === 'submitted' ? 'pending' : latest?.status || (row.status === 'assigned' ? 'draft' : row.status), info: row.version?.instructions || '', remarks: latest?.review_notes || '', notes: latest?.student_note || '', submissions }; })); }).catch((cause) => { if (active) setReportsError(cause.message || 'Could not load your reports.'); });
    return () => { active = false; };
  }, []);
  const reqList = liveRequirements || [];
  const approvedCount = reqList.filter((r) => r.status === 'approved').length;
  const allApproved = reqList.length > 0 && approvedCount === reqList.length;
  const items = seg === 'req' || seg === 'onb'
    ? reqList
    : (seg === 'rep' ? (liveReports || []) : []);
  const q = search.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    const effectiveStatus = isOverdue(item) ? 'overdue' : (item.status || 'pending');
    if (!onboardingOnly && statusFilter !== 'all' && effectiveStatus !== statusFilter) return false;
    if (!onboardingOnly && q) {
      const hay = `${item.title || ''} ${item.remarks || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  return (
    <Screen title={onboardingOnly ? 'OJT Setup' : 'Requirements'}>
      {onboardingOnly ? (
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 8 }}>
          <Btn small variant="ghost" icon="log-out" label="Sign out" onPress={signOut} />
        </View>
      ) : (
        <>
          <Seg value={seg === 'onb' ? 'req' : seg} onChange={(k) => { setSeg(k); setStatusFilter('all'); }} options={[{ k: 'req', l: 'Requirements' }, { k: 'rep', l: 'Reports' }]} />
          <SearchBar value={search} onChange={setSearch} placeholder={seg === 'rep' ? 'Search reports...' : 'Search requirements...'} />
          <Chips
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { k: 'all', l: 'All' },
              { k: 'approved', l: 'Approved' },
              { k: 'pending', l: 'Pending' },
              { k: 'submitted', l: 'Submitted' },
              { k: 'returned', l: 'Returned' },
              { k: 'overdue', l: 'Overdue' },
            ]}
          />
        </>
      )}
      {seg === 'req' && requirementsLoading ? <Text style={s.muted}>Loading your official requirements…</Text> : null}
      {seg === 'req' && requirementsError ? <Text style={s.err}>⚠ {requirementsError}</Text> : null}
      {seg === 'rep' && liveReports === null && !reportsError ? <Text style={s.muted}>Loading your official reports…</Text> : null}
      {seg === 'rep' && reportsError ? <Text style={s.err}>⚠ {reportsError}</Text> : null}
      {seg === 'onb' ? (
        <View style={{ marginBottom: 12 }}>
          <Text style={[s.h1, { marginBottom: 10 }]}>OJT Setup</Text>
          <Card style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 4 }}>
              {[
                { n: '1', l: 'Student Details', st: 'Completed', ok: true },
                { n: '2', l: 'Required Docs', st: allApproved ? 'Completed' : 'In Progress', ok: allApproved },
                { n: '3', l: 'Coord Review', st: allApproved ? 'Completed' : 'In Progress', ok: allApproved },
                { n: '4', l: 'Dashboard', st: allApproved ? 'Unlocked' : 'Pending', ok: allApproved },
              ].map((step) => (
                <View key={step.n} style={{ flex: 1, alignItems: 'center' }}>
                  <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: step.ok ? C.ok : C.navy, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{step.ok ? '✓' : step.n}</Text>
                  </View>
                  <Text style={{ fontSize: 10.5, fontWeight: '700', textAlign: 'center', marginTop: 4 }}>{step.l}</Text>
                  <Text style={{ fontSize: 9.5, color: step.ok ? C.ok : C.muted, textAlign: 'center' }}>{step.st}</Text>
                </View>
              ))}
            </View>
          </Card>
          <Card style={{ marginBottom: 10 }}>
            <Text style={s.muted}>STUDENT</Text>
            <Text style={s.h2}>{session?.name || 'Student'}</Text>
            <Text style={[s.muted, { marginTop: 4 }]}>
              {[session?.student_id_no, session?.program].filter(Boolean).join(' · ') || 'OJT Trainee'}
            </Text>
          </Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
            <Text style={s.h2}>Required OJT Documents</Text>
            <Text style={s.muted}>{approvedCount}/{reqList.length} approved</Text>
          </View>
        </View>
      ) : null}
      {filteredItems.map((r) => (
        <Tap key={r.id} label={r.title} onPress={() => nav.push('detail', { kind: kindOf, item: r })} style={s.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <Text style={[s.h2, { flex: 1 }]}>{r.title}</Text><Pill status={isOverdue(r) ? 'overdue' : r.status} />
          </View>
          {r.due ? <Text style={[s.muted, { marginTop: 6 }]}>Due {fmt(r.due)}</Text> : null}
          {r.remarks && r.status === 'returned' ? <Text style={{ color: C.danger, fontSize: 12.5, marginTop: 8 }}>Coordinator: {r.remarks}</Text> : null}
          {r.status === 'approved' ? <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}><Icon name="lock" size={12} color={C.muted} /><Text style={s.muted}>Approved · protected</Text></View> : null}
        </Tap>
      ))}
      {seg === 'req' && !requirementsLoading && liveRequirements?.length === 0 ? <Card><Text style={s.muted}>No requirements are assigned to your active OJT enrollment.</Text></Card> : null}
      {seg === 'rep' && liveReports?.length === 0 ? <Card><Text style={s.muted}>No reports are assigned to your active OJT enrollment.</Text></Card> : null}
    </Screen>
  );
}
