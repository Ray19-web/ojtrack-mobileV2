import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Pill, Card, Chips, Fab, SearchBar, Empty, Notice, Screen, Sheet, Tap } from '../../components/index';
import { s } from '../../theme/index';
import { archiveAdminStudent, assignAdminStudent, fetchAdminOverview, fetchAdminStudentDetails, fetchAdminStudents, restoreAdminStudent, saveAdminStudentProfile } from '../../lib/admin';
import { createManagedAccount, fetchAccountOptions } from '../../lib/accounts';
import { AccountCreateSheet } from './sheets/AccountCreateSheet';
import { StudentSheet } from './sheets/StudentSheet';
import { useApp } from '../../context/AppContext';

const PAGE_SIZE = 30;

export function AdminStudents() {
  const { notify } = useApp();
  const [archive, setArchive] = useState('active');
  const [q, setQ] = useState('');
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [overviewState, setOverviewState] = useState({ status: 'loading', data: null, error: '' });
  const [overviewRevision, setOverviewRevision] = useState(0);
  const [sheet, setSheet] = useState(null);
  const [createSheet, setCreateSheet] = useState(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      fetchAdminStudents({ search: q, archived: archive === 'archived', offset, limit: PAGE_SIZE })
        .then((result) => { if (active) { setData(result); setError(''); } })
        .catch((cause) => { if (active) setError(cause.message || 'Could not load student records.'); })
        .finally(() => { if (active) setLoading(false); });
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [q, archive, offset, revision]);
  useEffect(() => {
    let active = true;
    fetchAdminOverview()
      .then((overview) => { if (active) setOverviewState({ status: 'ready', data: overview, error: '' }); })
      .catch((cause) => { if (active) setOverviewState({ status: 'error', data: null, error: cause.message || 'Could not load official student options.' }); });
    return () => { active = false; };
  }, [overviewRevision]);

  const reset = (change) => { change(); setOffset(0); };
  const retryOverview = () => {
    setOverviewState({ status: 'loading', data: null, error: '' });
    setOverviewRevision((value) => value + 1);
  };
  const retryList = () => {
    setError('');
    setRevision((value) => value + 1);
  };
  const optionsReady = overviewState.status === 'ready';
  const rows = data?.rows || [];
  const open = async (student) => {
    const fallback = { name: student.name, status: student.accountStatus, email: overviewState.data?.userEmails?.[String(student.userId)] || '' };
    setSheet({ item: { id: student.id, user_id: student.userId, users: fallback }, loading: true });
    try {
      const item = await fetchAdminStudentDetails(student.id, student.userId, fallback);
      setSheet({ item, loading: false });
    } catch (cause) {
      setSheet({ loading: false, error: cause.message || 'Could not load student details.' });
    }
  };
  const openCreateStudent = async () => {
    if (overviewState.status === 'error') retryOverview();
    setCreateSheet({ loading: true });
    try {
      const options = await fetchAccountOptions();
      setCreateSheet({ options });
    } catch (cause) {
      setCreateSheet({ error: cause.message || 'Could not load protected student options.' });
    }
  };
  const createStudent = async (account, adminPassword, requestId) => {
    const result = await createManagedAccount(account, adminPassword, requestId);
    setOffset(0);
    setRevision((value) => value + 1);
    notify('Created student account.');
    return result;
  };
  const refresh = () => { setData(null); setOffset(0); setRevision((value) => value + 1); };
  const requireOptions = () => { if (!optionsReady) throw new Error('Load official administrator options before changing a student.'); };
  const profileSave = async (value) => { requireOptions(); const result = await saveAdminStudentProfile(value); setSheet(null); notify(`Updated ${result.name}.`); refresh(); };
  const assignmentSave = async (value) => { requireOptions(); const result = await assignAdminStudent(value); setSheet(null); notify(`Updated assignment for ${result.program_code}.`); refresh(); };
  const archiveStudent = async (id) => { requireOptions(); await archiveAdminStudent(id); setSheet(null); notify('Student archived. Historical records are preserved.'); refresh(); };
  const restoreStudent = async (id) => { requireOptions(); await restoreAdminStudent(id); setSheet(null); notify('Student restored.'); refresh(); };
  return (
    <Screen title="Students" fab={<Fab label="New student" text="Add" onPress={openCreateStudent} />}>
      <Notice icon="shield">Official student and active-term records. Provision new students with + Add, or tap a student to update, assign, archive, or restore.</Notice>
      {overviewState.status === 'loading' ? <Notice tone="warn" icon="clock">Loading official student options…</Notice> : null}
      {overviewState.status === 'error' ? <View style={{ marginBottom: 12 }}><Notice tone="bad" icon="alert-circle">{overviewState.error}</Notice><Btn small variant="ghost" label="Retry loading student options" onPress={retryOverview} /></View> : null}
      <SearchBar value={q} onChange={(value) => reset(() => setQ(value))} placeholder="Search student name or ID" />
      <Chips wrap={false} value={archive} onChange={(value) => reset(() => setArchive(value))} options={[{ k: 'active', l: 'Active' }, { k: 'archived', l: 'Archived' }]} />
      <View style={{ height: 14 }} />
      {loading && !data ? <Notice tone="warn" icon="clock">Loading official student records…</Notice> : null}
      {error ? <View style={{ marginBottom: 12 }}><Notice tone="bad" icon="alert-circle">{error}</Notice><Btn small variant="ghost" icon="refresh-cw" label="Retry" onPress={retryList} /></View> : null}
      {data && !data.activeTerm && archive === 'active' ? <Notice tone="warn" icon="info">No academic term is active. Student identity records are shown, but there are no current OJT enrollment details.</Notice> : null}
      {!loading && !error && rows.length ? <Card style={{ paddingVertical: 4 }}>{rows.map((student, index) => (
        <Tap key={student.id} label={`Open ${student.name}`} style={[s.row, index < rows.length - 1 && s.kvLine]} onPress={() => open(student)}>
          <View style={{ flex: 1 }}><Text style={s.rowTitle}>{student.name}</Text><Text style={s.muted}>{student.studentId} · {student.program}</Text><Text style={s.muted}>{student.company} · Coordinator: {student.coordinator}</Text></View><View style={{ alignItems: 'flex-end', gap: 5 }}><Pill status={student.accountStatus} /><Text style={s.muted}>{student.ojtStatus} · {student.requiredHours || '—'} hrs</Text></View>
        </Tap>
      ))}</Card> : null}
      {!loading && !error && !rows.length ? <Empty icon="users" title={archive === 'archived' ? 'No archived students' : 'No students found'} text="Try another search or archive filter." /> : null}
      {data && !error ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 12 }}><Btn small variant="ghost" label="Previous" disabled={offset === 0 || loading} onPress={() => setOffset((value) => Math.max(0, value - PAGE_SIZE))} /><Text style={[s.muted, { alignSelf: 'center' }]}>Page {Math.floor(offset / PAGE_SIZE) + 1}</Text><Btn small variant="ghost" label="Next" disabled={!data.hasMore || loading} onPress={() => setOffset((value) => value + PAGE_SIZE)} /></View> : null}
      {sheet?.loading ? <Sheet title="Student details" onClose={() => setSheet(null)}><Notice tone="warn" icon="clock">Loading official student details…</Notice></Sheet> : null}
      {sheet?.error ? <Sheet title="Student details" onClose={() => setSheet(null)}><Notice tone="bad" icon="alert-circle">{sheet.error}</Notice></Sheet> : null}
      {sheet && !sheet.loading && !sheet.error ? <StudentSheet item={sheet.item} optionsStatus={overviewState.status} optionsError={overviewState.error} onRetryOptions={retryOverview} programs={overviewState.data?.programs || []} companies={overviewState.data?.companies || []} onClose={() => setSheet(null)} onProfileSave={profileSave} onAssignmentSave={assignmentSave} onArchive={archiveStudent} onRestore={restoreStudent} /> : null}
      {createSheet?.loading ? <Sheet title="New student" onClose={() => setCreateSheet(null)}><Notice tone="warn" icon="clock">Loading protected student options…</Notice></Sheet> : null}
      {createSheet?.error ? <Sheet title="New student" onClose={() => setCreateSheet(null)}><Notice tone="bad" icon="alert-circle">{createSheet.error}</Notice></Sheet> : null}
      {createSheet?.options ? <AccountCreateSheet fixedRole="student" options={createSheet.options} programs={overviewState.data?.programs || []} onClose={() => setCreateSheet(null)} onCreate={createStudent} /> : null}
    </Screen>
  );
}
