import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Chips, Card, Empty, Fab, Notice, Pill, Row, SearchBar, Seg, Sheet, Screen } from '../../components/index';
import { s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { activateAdminTerm, deleteAdminTerm, fetchAdminCompanyNameData, fetchAdminCoordinatorDetails, fetchAdminOverview, fetchAdminTerms, saveAdminCompanyDetails, saveAdminCoordinatorDetails, saveAdminProgram, saveAdminTerm } from '../../lib/admin';
import { createManagedAccount, fetchAccountOptions } from '../../lib/accounts';
import { AccountCreateSheet } from './sheets/AccountCreateSheet';
import { TermSheet } from './sheets/TermSheet';
import { ProgramSheet } from './sheets/ProgramSheet';
import { CoordSheet } from './sheets/CoordSheet';
import { CompanySheet } from './sheets/CompanySheet';

export function AdminSetup({ params }) {
  const { notify } = useApp();
  const [seg, setSeg] = useState(params?.seg || 'terms');
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [prevParamSeg, setPrevParamSeg] = useState(params?.seg);
  if (params?.seg !== prevParamSeg) {
    setPrevParamSeg(params?.seg);
    if (params?.seg) { setSeg(params.seg); setQ(''); setStatusFilter('active'); }
  }
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [revision, setRevision] = useState(0);
  const [termAction, setTermAction] = useState(null);
  const [termActionError, setTermActionError] = useState('');
  const [programSheet, setProgramSheet] = useState(null);
  const [coordinatorSheet, setCoordinatorSheet] = useState(null);
  const [companySheet, setCompanySheet] = useState(null);
  const [createSheet, setCreateSheet] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([fetchAdminOverview(), fetchAdminTerms()])
      .then(([overview, terms]) => {
        if (active) {
          setData({ overview, terms });
          setError('');
        }
      })
      .catch((cause) => {
        if (active) setError(cause.message || 'Could not load administrator setup.');
      })
      .finally(() => {
        if (active) setRefreshing(false);
      });
    return () => { active = false; };
  }, [revision]);
  const reload = () => {
    setRefreshing(true);
    setError('');
    setRevision((value) => value + 1);
  };
  const saveTerm = async (value) => {
    const result = await saveAdminTerm(value);
    setTermAction(null);
    notify(value.id ? `Updated ${result.label}.` : `Created draft ${result.label}.`);
    reload();
  };
  const runTermAction = async () => {
    if (!termAction) return;
    if (!confirming) { setConfirming(true); setTermActionError(''); return; }
    setBusy(true);
    setTermActionError('');
    try {
      if (termAction.kind === 'activate') {
        const result = await activateAdminTerm(termAction.term.id, data.terms.activeTermId);
        notify(`${result.activated_label} is now active.${Number(result.unfinished_enrollments || 0) ? ` ${result.unfinished_enrollments} unfinished enrollment(s) were closed with the prior term.` : ''}`);
      } else {
        await deleteAdminTerm(termAction.term.id);
        notify(`Deleted draft ${termAction.term.label}.`);
      }
      setTermAction(null);
      setConfirming(false);
      reload();
    } catch (cause) {
      setTermActionError(cause.message || 'Could not complete the academic-term action.');
    } finally {
      setBusy(false);
    }
  };
  const saveProgram = async (value) => {
    const result = await saveAdminProgram(value);
    setProgramSheet(null);
    notify(value.id ? `Updated ${result.code}.` : `Created ${result.code}.`);
    reload();
  };
  const openCoordinator = async (coordinator) => {
    setCoordinatorSheet({ item: coordinator, loading: true });
    try {
      const details = await fetchAdminCoordinatorDetails(coordinator.id, coordinator.user_id);
      setCoordinatorSheet({ item: { ...coordinator, ...details }, loading: false });
    } catch (cause) {
      setCoordinatorSheet({ item: coordinator, loading: false, error: cause.message || 'Could not load coordinator details.' });
    }
  };
  const saveCoordinator = async (value) => {
    const result = await saveAdminCoordinatorDetails(value);
    setCoordinatorSheet(null);
    notify(`Updated ${result.name || value.name || 'coordinator'} details.`);
    reload();
  };
  const openCompany = async (company) => {
    setCompanySheet({ item: company, loading: true });
    try {
      const nameData = await fetchAdminCompanyNameData(company.id);
      setCompanySheet({ item: { ...company, ...nameData }, loading: false });
    } catch (cause) {
      setCompanySheet({ item: company, loading: false, error: cause.message || 'Could not load company details.' });
    }
  };
  const saveCompany = async (value) => {
    const result = await saveAdminCompanyDetails(value);
    setCompanySheet(null);
    notify(`Updated ${result.company_name || value.companyName}.`);
    reload();
  };
  const openCreateAccount = async (targetRole) => {
    setCreateSheet({ role: targetRole, loading: true });
    try {
      const options = await fetchAccountOptions();
      setCreateSheet({ role: targetRole, options });
    } catch (cause) {
      setCreateSheet({ role: targetRole, error: cause.message || 'Could not load protected account options.' });
    }
  };
  const createAccount = async (account, adminPassword, requestId) => {
    const result = await createManagedAccount(account, adminPassword, requestId);
    reload();
    notify(`Created ${account.role === 'company' ? 'company' : 'coordinator'} account.`);
    return result;
  };
  if (!data && !error) return <Screen title="Setup"><Notice tone="warn" icon="clock">Loading official setup records…</Notice></Screen>;
  if (!data) {
    return (
      <Screen title="Setup">
        <Notice tone="bad" icon="alert-circle">{error}</Notice>
        <Btn variant="ghost" icon="refresh-cw" label={refreshing ? 'Retrying…' : 'Retry'} disabled={refreshing} onPress={reload} />
      </Screen>
    );
  }
  const { overview, terms } = data;
  const current = { terms: terms.terms || [], programs: overview.programs || [], coords: overview.coordinators || [], companies: overview.companies || [] };
  const needle = q.trim().toLowerCase();
  const matchesStatus = (item) => statusFilter === 'all' || item.status === statusFilter;
  const filtered = {
    terms: current.terms.filter((t) => matchesStatus(t) && (!needle || `${t.label || ''} ${t.semester || ''}`.toLowerCase().includes(needle))),
    programs: current.programs.filter((p) => matchesStatus(p) && (!needle || `${p.code || ''} ${p.name || ''} ${p.coordinator_name || ''}`.toLowerCase().includes(needle))),
    coords: current.coords.filter((c) => matchesStatus(c) && (!needle || `${c.name || ''} ${c.coordinator_id_no || ''} ${c.department || ''} ${c.email || ''}`.toLowerCase().includes(needle))),
    companies: current.companies.filter((c) => matchesStatus(c) && (!needle || `${c.company_name || ''} ${c.supervisor_name || ''} ${c.location || ''}`.toLowerCase().includes(needle))),
  };
  const label = { terms: 'Academic terms', programs: 'Programs', coords: 'Coordinators', companies: 'Companies' }[seg];
  const searchPlaceholder = {
    terms: 'Search academic terms',
    programs: 'Search program code or name',
    coords: 'Search coordinator name, ID, or email',
    companies: 'Search company, supervisor, or location',
  }[seg];
  const filterOptions = seg === 'terms'
    ? [{ k: 'all', l: 'All' }, { k: 'active', l: 'Active' }, { k: 'draft', l: 'Draft' }, { k: 'closed', l: 'Closed' }]
    : [{ k: 'all', l: 'All' }, { k: 'active', l: 'Active' }, { k: 'inactive', l: 'Inactive' }];
  const addAction = {
    terms: { label: 'New academic term', onPress: () => { setConfirming(false); setTermActionError(''); setTermAction({ kind: 'form', term: null }); } },
    programs: { label: 'New program', onPress: () => setProgramSheet({}) },
    coords: { label: 'New coordinator', onPress: () => openCreateAccount('coordinator') },
    companies: { label: 'New company', onPress: () => openCreateAccount('company') },
  }[seg];
  return <Screen title="Setup" fab={addAction ? <Fab label={addAction.label} text="Add" onPress={addAction.onPress} /> : null}>
    <Seg value={seg} onChange={(next) => { setSeg(next); setQ(''); setStatusFilter('active'); }} options={[{ k: 'terms', l: 'Terms' }, { k: 'programs', l: 'Programs' }, { k: 'coords', l: 'Coords' }, { k: 'companies', l: 'Companies' }]} />
    <Notice icon="shield">Official administrator setup records. Every change is verified by the server and recorded in the audit log.</Notice>
    {error ? <View style={{ marginBottom: 12 }}><Notice tone="bad" icon="alert-circle">{error}</Notice><Btn small variant="ghost" icon="refresh-cw" label={refreshing ? 'Refreshing…' : 'Retry'} disabled={refreshing} onPress={reload} /></View> : null}
    <Text style={s.h1}>{label}</Text>
    <SearchBar value={q} onChange={setQ} placeholder={searchPlaceholder} />
    <Chips wrap={false} value={statusFilter} onChange={setStatusFilter} options={filterOptions} />
    <View style={{ height: 14 }} />
    {seg === 'terms' ? (filtered.terms.length ? filtered.terms.map((term) => <Card key={term.id}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text style={[s.h2, { flex: 1 }]}>{term.label}</Text><Pill status={term.status} label={term.status === 'draft' ? 'Draft' : undefined} /></View><Text style={[s.muted, { marginTop: 6 }]}>Dates: {term.starts_on || 'Not set'} – {term.ends_on || 'Not set'}</Text><Text style={s.muted}>Enrollments: {term.enrollments || 0} · Ongoing: {term.unfinished_enrollments || 0}</Text>{term.status !== 'closed' ? <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 10 }}><Btn small variant="ghost" label="Edit" onPress={() => { setConfirming(false); setTermActionError(''); setTermAction({ kind: 'form', term }); }} />{term.status === 'draft' ? <><Btn small label="Activate" onPress={() => { setConfirming(false); setTermActionError(''); setTermAction({ kind: 'activate', term }); }} /><Btn small variant="danger" label="Delete draft" onPress={() => { setConfirming(false); setTermActionError(''); setTermAction({ kind: 'delete', term }); }} /></> : null}</View> : <Notice tone="warn" icon="lock">Closed terms are read-only to preserve history.</Notice>}</Card>) : <Empty icon="calendar" title="No academic terms" text={q || statusFilter !== 'all' ? 'Try another search or status filter.' : 'Create a draft term before activating it.'} />) : null}
    {seg === 'programs' ? (filtered.programs.length ? <Card style={{ paddingVertical: 4 }}>{filtered.programs.map((program, index) => <Row key={program.id} icon="layers" title={`${program.code} · ${program.name}`} sub={`${program.student_count || 0} students · ${program.active_ojt_count || 0} active OJT · ${program.coordinator_name || 'No coordinator assigned'}`} last={index === filtered.programs.length - 1} right={<Pill status={program.status} />} onPress={() => setProgramSheet(program)} />)}</Card> : <Empty icon="layers" title="No programs" text={q || statusFilter !== 'all' ? 'Try another search or status filter.' : undefined} />) : null}
    {seg === 'coords' ? (filtered.coords.length ? <Card style={{ paddingVertical: 4 }}>{filtered.coords.map((coordinator, index) => <Row key={coordinator.id} avatar={coordinator.name} title={coordinator.name} sub={`${coordinator.coordinator_id_no || 'No coordinator ID'} · ${coordinator.department || 'No program'} · ${coordinator.email || 'No email'} · ${coordinator.student_count || 0} students`} last={index === filtered.coords.length - 1} right={<Pill status={coordinator.status} />} onPress={() => openCoordinator(coordinator)} />)}</Card> : <Empty icon="users" title="No coordinators" text={q || statusFilter !== 'all' ? 'Try another search or status filter.' : undefined} />) : null}
    {seg === 'companies' ? (filtered.companies.length ? <Card style={{ paddingVertical: 4 }}>{filtered.companies.map((company, index) => <Row key={company.id} icon="briefcase" title={company.company_name} sub={`Supervisor: ${company.supervisor_name || 'Not set'} · ${company.trainee_count || 0} trainees · ${company.location || 'No location'}`} last={index === filtered.companies.length - 1} right={<Pill status={company.status} />} onPress={() => openCompany(company)} />)}</Card> : <Empty icon="briefcase" title="No companies" text={q || statusFilter !== 'all' ? 'Try another search or status filter.' : undefined} />) : null}
    {termAction?.kind === 'form' ? <TermSheet term={termAction.term} onClose={() => setTermAction(null)} onSave={saveTerm} /> : null}
    {programSheet ? <ProgramSheet item={programSheet.id ? programSheet : null} programs={current.programs} onClose={() => setProgramSheet(null)} onSave={saveProgram} /> : null}
    {coordinatorSheet?.loading ? <Sheet title="Coordinator details" onClose={() => setCoordinatorSheet(null)}><Notice tone="warn" icon="clock">Loading official coordinator details…</Notice></Sheet> : null}
    {coordinatorSheet?.error ? <Sheet title="Coordinator details" onClose={() => setCoordinatorSheet(null)}><Notice tone="bad" icon="alert-circle">{coordinatorSheet.error}</Notice></Sheet> : null}
    {coordinatorSheet && !coordinatorSheet.loading && !coordinatorSheet.error ? <CoordSheet item={coordinatorSheet.item} programs={current.programs} existingCoordinators={current.coords} onClose={() => setCoordinatorSheet(null)} onSave={saveCoordinator} /> : null}
    {companySheet?.loading ? <Sheet title="Company details" onClose={() => setCompanySheet(null)}><Notice tone="warn" icon="clock">Loading official company details…</Notice></Sheet> : null}
    {companySheet?.error ? <Sheet title="Company details" onClose={() => setCompanySheet(null)}><Notice tone="bad" icon="alert-circle">{companySheet.error}</Notice></Sheet> : null}
    {companySheet && !companySheet.loading && !companySheet.error ? <CompanySheet item={companySheet.item} onClose={() => setCompanySheet(null)} onSave={saveCompany} onMoaSaved={reload} /> : null}
    {createSheet?.loading ? <Sheet title={createSheet.role === 'company' ? 'New company' : 'New coordinator'} onClose={() => setCreateSheet(null)}><Notice tone="warn" icon="clock">Loading protected account options…</Notice></Sheet> : null}
    {createSheet?.error ? <Sheet title={createSheet.role === 'company' ? 'New company' : 'New coordinator'} onClose={() => setCreateSheet(null)}><Notice tone="bad" icon="alert-circle">{createSheet.error}</Notice></Sheet> : null}
    {createSheet?.options ? <AccountCreateSheet fixedRole={createSheet.role} options={createSheet.options} programs={current.programs} existingCoordinators={current.coords} onClose={() => setCreateSheet(null)} onCreate={createAccount} /> : null}
    {termAction && termAction.kind !== 'form' ? <Sheet title={termAction.kind === 'activate' ? 'Activate academic term' : 'Delete draft term'} onClose={() => { if (!busy) { setTermAction(null); setTermActionError(''); setConfirming(false); } }} footer={<Btn label={busy ? 'Saving…' : confirming ? `Confirm ${termAction.kind}` : termAction.kind === 'activate' ? 'Activate term' : 'Delete draft'} variant={termAction.kind === 'delete' ? 'danger' : 'primary'} disabled={busy} onPress={runTermAction} />}>{termActionError ? <Notice tone="bad" icon="alert-circle">{termActionError}</Notice> : null}<Notice tone={termAction.kind === 'delete' ? 'bad' : 'warn'} icon="alert-circle">{termAction.kind === 'activate' ? `Activating ${termAction.term.label} closes the current active term. The server will check for stale data and report unfinished enrollments.` : `Delete ${termAction.term.label} only if it has no enrollments. This cannot be undone.`}</Notice>{confirming ? <Notice tone="bad" icon="alert-circle">Confirm this action to continue.</Notice> : null}</Sheet> : null}
  </Screen>;
}
