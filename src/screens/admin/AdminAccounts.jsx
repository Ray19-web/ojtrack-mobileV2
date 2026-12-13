import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Avatar, Pill, Card, Seg, Chips, Check, SearchBar, Empty, Notice, Sheet, Tap, KV, Screen } from '../../components/index';
import { s } from '../../theme/index';
import { ROLE_LABEL } from '../../constants/roles';
import { useApp } from '../../context/AppContext';
import { archiveAdminAccount, bulkAdminAccountAction, bulkRestoreAdminAccounts, fetchAdminAccounts, restoreAdminAccount, toggleAdminAccountStatus } from '../../lib/admin';

const PAGE_SIZE = 30;

export function AdminAccounts() {
  const { session, notify } = useApp();
  const [seg, setSeg] = useState('accounts');
  const [role, setRole] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [q, setQ] = useState('');
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [bulkIds, setBulkIds] = useState([]);
  const [bulkConfirm, setBulkConfirm] = useState('');
  const [revision, setRevision] = useState(0);
  const archived = seg === 'archived';

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      fetchAdminAccounts({ search: q, role: role === 'all' ? '' : role, status: statusFilter === 'all' ? '' : statusFilter, archived, offset, limit: PAGE_SIZE })
        .then((result) => { if (active) { setData(result); setError(''); } })
        .catch((cause) => { if (active) setError(cause.message || 'Could not load user accounts.'); })
        .finally(() => { if (active) setLoading(false); });
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [q, role, statusFilter, archived, offset, revision]);
  const reset = (change) => { change(); setOffset(0); setBulkIds([]); setBulkConfirm(''); };
  const rows = data?.rows || [];
  const selectableIds = rows.filter((account) => Number(account.id) !== Number(session?.id)).map((account) => account.id);
  const allSelected = selectableIds.length > 0 && selectableIds.every((id) => bulkIds.includes(id));
  const selectedRows = rows.filter((account) => bulkIds.includes(account.id));
  const hasActiveSelected = selectedRows.some((account) => account.status === 'active');
  const hasInactiveSelected = selectedRows.some((account) => account.status === 'inactive');
  const roleText = (r) => ROLE_LABEL[r] || (r === 'company' ? 'Company' : r);
  const toggle = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const result = await toggleAdminAccountStatus(selected.id);
      setSelected(null);
      notify(`${selected.name} is now ${result.status}.`);
      setData(null);
      setRevision((value) => value + 1);
    } catch (cause) {
      setError(cause.message || 'Could not change account status.');
    } finally { setBusy(false); }
  };
  const archiveOrRestore = async () => {
    if (!selected || !confirming) { setConfirming(true); return; }
    setBusy(true);
    try {
      const result = selected.status === 'archived' ? await restoreAdminAccount(selected.id) : await archiveAdminAccount(selected.id);
      const nextStatus = result.status || (selected.status === 'archived' ? 'active' : 'archived');
      setSelected(null); setConfirming(false);
      notify(`${selected.name} is now ${nextStatus}.`);
      setData(null); setRevision((value) => value + 1);
    } catch (cause) {
      setError(cause.message || `Could not ${selected.status === 'archived' ? 'restore' : 'archive'} this account.`);
    } finally { setBusy(false); }
  };
  const runBulk = async (action) => {
    if (!bulkIds.length) return;
    if (bulkConfirm !== action) { setBulkConfirm(action); return; }
    setBusy(true);
    try {
      const result = action === 'restore' ? await bulkRestoreAdminAccounts(bulkIds) : await bulkAdminAccountAction(bulkIds, action);
      const changed = result.restored_count ?? result.changed_count ?? 0;
      setBulkIds([]); setBulkConfirm(''); setData(null); setRevision((value) => value + 1);
      notify(`${changed} account${changed === 1 ? '' : 's'} ${action === 'restore' ? 'restored' : `${action}d`}.`);
    } catch (cause) {
      setError(cause.message || 'Could not complete the bulk account action.');
    } finally { setBusy(false); }
  };
  return (
    <Screen title="User accounts">
      <Seg value={seg} onChange={(next) => reset(() => setSeg(next))} options={[{ k: 'accounts', l: 'Accounts' }, { k: 'archived', l: 'Archived' }]} />
      <Notice icon="shield">Official administrator account records. Export remains unavailable until a protected export workflow is implemented.</Notice>
      <SearchBar value={q} onChange={(next) => reset(() => setQ(next))} placeholder="Search name or email" />
      {bulkIds.length ? (
        <Card>
          <Text style={[s.h2, { marginBottom: 8 }]}>{bulkIds.length} selected</Text>
          {bulkConfirm ? <Notice tone="bad" icon="alert-circle">Confirm this bulk action. The server will enforce self-protection, valid account state and the 500-account limit.</Notice> : null}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {!allSelected && selectableIds.length > 1 ? <Btn small variant="soft" label="Select all" disabled={busy} onPress={() => { setBulkConfirm(''); setBulkIds(selectableIds); }} style={{ paddingHorizontal: 10 }} /> : null}
              <Btn small variant="ghost" label="Clear" disabled={busy} onPress={() => { setBulkIds([]); setBulkConfirm(''); }} style={{ paddingHorizontal: 10 }} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {archived ? <Btn small label={bulkConfirm === 'restore' ? 'Confirm' : 'Restore'} icon="rotate-ccw" disabled={busy} onPress={() => runBulk('restore')} style={{ paddingHorizontal: 10 }} /> : <>{hasInactiveSelected && !hasActiveSelected ? <Btn small variant="soft" label={bulkConfirm === 'activate' ? 'Confirm' : 'Activate'} disabled={busy} onPress={() => runBulk('activate')} style={{ paddingHorizontal: 10 }} /> : null}{hasActiveSelected && !hasInactiveSelected ? <Btn small variant="danger" label={bulkConfirm === 'deactivate' ? 'Confirm' : 'Deactivate'} disabled={busy} onPress={() => runBulk('deactivate')} style={{ paddingHorizontal: 10 }} /> : null}<Btn small variant="danger" label={bulkConfirm === 'archive' ? 'Confirm' : 'Archive'} disabled={busy} onPress={() => runBulk('archive')} style={{ paddingHorizontal: 10 }} /></>}
            </View>
          </View>
        </Card>
      ) : (
        <>
          <Chips wrap={false} value={role} onChange={(next) => reset(() => setRole(next))} options={[{ k: 'all', l: 'All roles' }, { k: 'student', l: 'Students' }, { k: 'coordinator', l: 'Coordinators' }, { k: 'company', l: 'Companies' }, { k: 'admin', l: 'Admins' }]} />
          {!archived ? <><View style={{ height: 8 }} /><Chips wrap={false} value={statusFilter} onChange={(next) => reset(() => setStatusFilter(next))} options={[{ k: 'all', l: 'All statuses' }, { k: 'active', l: 'Active' }, { k: 'inactive', l: 'Inactive' }]} /></> : null}
          <View style={{ height: 14 }} />
        </>
      )}
      {loading && !data ? <Notice tone="warn" icon="clock">Loading official accounts…</Notice> : null}
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {!loading && !error && rows.length ? <Card style={{ paddingVertical: 4 }}>{rows.map((account, index) => {
        const isSelf = Number(account.id) === Number(session?.id);
        return (
          <View key={account.id} style={[s.row, index < rows.length - 1 && s.kvLine]}><Check on={bulkIds.includes(account.id)} disabled={isSelf} label="" onChange={() => { if (isSelf) return; setBulkConfirm(''); setBulkIds((ids) => ids.includes(account.id) ? ids.filter((id) => id !== account.id) : [...ids, account.id]); }} /><Tap label={`Manage ${account.name}`} onPress={() => { setConfirming(false); setSelected(account); }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }} hitSlop={0}><Avatar name={account.name} size={38} /><View style={{ flex: 1 }}><Text style={s.rowTitle} numberOfLines={1}>{account.name}</Text><Text style={s.muted} numberOfLines={1}>{roleText(account.role)} · {account.email || 'No email on file'}</Text></View><Pill status={account.status} /></Tap></View>
        );
      })}</Card> : null}
      {!loading && !error && !rows.length ? <Empty icon="users" title={archived ? 'No archived accounts' : 'No accounts found'} text="Try a different search or role filter." /> : null}
      {data && !error ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 12 }}>
        <Btn small variant="ghost" label="Previous" disabled={offset === 0 || loading} onPress={() => setOffset((value) => Math.max(0, value - PAGE_SIZE))} />
        <Text style={[s.muted, { alignSelf: 'center' }]}>Page {Math.floor(offset / PAGE_SIZE) + 1}</Text>
        <Btn small variant="ghost" label="Next" disabled={!data.hasMore || loading} onPress={() => setOffset((value) => value + PAGE_SIZE)} />
      </View> : null}
      {selected ? <Sheet title="Manage account" onClose={() => !busy && setSelected(null)} footer={<>{selected.status !== 'archived' ? <Btn label={busy ? 'Saving…' : selected.status === 'active' ? 'Deactivate account' : 'Reactivate account'} icon={selected.status === 'active' ? 'user-x' : 'user-check'} variant={selected.status === 'active' ? 'danger' : 'primary'} disabled={busy || Number(selected.id) === Number(session?.id)} onPress={toggle} /> : null}<View style={{ height: 10 }} /><Btn label={busy ? 'Saving…' : confirming ? `Confirm ${selected.status === 'archived' ? 'restore' : 'archive'}` : selected.status === 'archived' ? 'Restore account' : 'Archive account'} icon={selected.status === 'archived' ? 'rotate-ccw' : 'archive'} variant={selected.status === 'archived' ? 'primary' : 'danger'} disabled={busy || Number(selected.id) === Number(session?.id)} onPress={archiveOrRestore} /></>}>
        <Card><KV k="Name" v={selected.name} /><KV k="Role" v={roleText(selected.role)} /><KV k="Sign-in" v={selected.email || 'No email on file'} /><KV k="Status" right={<Pill status={selected.status} />} last /></Card>
        {Number(selected.id) === Number(session?.id) ? <Notice tone="warn" icon="shield">You cannot deactivate or archive your own administrator account.</Notice> : confirming ? <Notice tone="bad" icon="alert-circle">Confirm this action. Archiving removes sign-in access but preserves historical records; restoring reactivates the account.</Notice> : <Notice icon="shield">Every change is confirmed by the server and writes an official audit entry.</Notice>}
      </Sheet> : null}
    </Screen>
  );
}
