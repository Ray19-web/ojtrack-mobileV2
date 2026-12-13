import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Btn, Card, Chips, Field, Notice, Seg, Sheet } from '../../../components/index';
import { s } from '../../../theme/index';
const { formatProgramChoiceLabel, validateStudentAssignmentInput, validateStudentProfileInput } = require('../../../lib/adminStudentValidation');

const extensionTypes = [{ k: 'PROFESSIONAL_TITLE', l: 'Title' }, { k: 'ACADEMIC_CREDENTIAL', l: 'Academic' }, { k: 'PROFESSIONAL_CREDENTIAL', l: 'Professional' }, { k: 'NAME_SUFFIX', l: 'Suffix' }];
const ojtStatusOptions = [
  { k: 'pending', l: 'Pending' },
  { k: 'not_started', l: 'Not started' },
  { k: 'ongoing', l: 'Ongoing' },
  { k: 'on_hold', l: 'On hold' },
  { k: 'completed', l: 'Completed' },
  { k: 'withdrawn', l: 'Withdrawn' },
];

function parseFallbackName(item) {
  if (item.first_name || item.middle_name || item.last_name) {
    return { firstName: item.first_name || '', middleName: item.middle_name || '', lastName: item.last_name || '' };
  }
  const raw = String(item.users?.name || item.name || '').trim();
  if (!raw) return { firstName: '', middleName: '', lastName: '' };
  if (raw.includes(',')) {
    const [last, rest = ''] = raw.split(',').map((s) => s.trim());
    const parts = rest.split(/\s+/).filter(Boolean);
    return { firstName: parts[0] || '', middleName: parts.slice(1).join(' '), lastName: last };
  }
  const parts = raw.split(/\s+/).filter(Boolean);
  return { firstName: parts[0] || '', middleName: parts.length > 2 ? parts.slice(1, -1).join(' ') : '', lastName: parts.length > 1 ? parts[parts.length - 1] : '' };
}

export function StudentSheet({ item, optionsStatus, optionsError, onRetryOptions, programs = [], companies = [], onClose, onProfileSave, onAssignmentSave, onArchive, onRestore }) {
  const [tab, setTab] = useState('profile');
  const activePrograms = useMemo(() => programs.filter((p) => p.status === 'active'), [programs]);
  const activeCompanies = useMemo(() => companies.filter((c) => c.status === 'active' && c.user_status === 'active'), [companies]);
  const parsedName = useMemo(() => parseFallbackName(item), [item]);
  const [profile, setProfile] = useState({
    name: item.users?.name || '',
    email: item.users?.email || '',
    firstName: parsedName.firstName,
    middleName: parsedName.middleName,
    lastName: parsedName.lastName,
    studentIdNo: item.student_id_no || '',
    contactNumber: item.contact_number || '',
    nameExtensions: item.name_extensions || [],
    programId: item.enrollment?.program_id || activePrograms[0]?.id || '',
    yearLevel: item.enrollment?.year_level || '',
  });
  const [assignment, setAssignment] = useState({
    programId: item.enrollment?.program_id || activePrograms[0]?.id || '',
    companyId: item.enrollment?.company_id || '',
    ojtStatus: item.enrollment?.status || 'pending',
    requiredHours: String(item.enrollment?.required_hours || 486),
  });
  const [issues, setIssues] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmArchive, setConfirmArchive] = useState(false);

  const profileProgramOptions = useMemo(() => {
    const list = activePrograms.map((p) => ({ k: String(p.id), l: formatProgramChoiceLabel(p) }));
    if (profile.programId && !list.some((o) => Number(o.k) === Number(profile.programId))) {
      const matched = programs.find((p) => Number(p.id) === Number(profile.programId));
      list.unshift({ k: String(profile.programId), l: matched ? formatProgramChoiceLabel(matched, true) : `Program #${profile.programId} (Inactive)` });
    }
    return list;
  }, [activePrograms, programs, profile.programId]);

  const assignmentProgramOptions = useMemo(() => {
    const list = activePrograms.map((p) => ({ k: String(p.id), l: formatProgramChoiceLabel(p) }));
    if (assignment.programId && !list.some((o) => Number(o.k) === Number(assignment.programId))) {
      const matched = programs.find((p) => Number(p.id) === Number(assignment.programId));
      list.unshift({ k: String(assignment.programId), l: matched ? formatProgramChoiceLabel(matched, true) : `Program #${assignment.programId} (Inactive)` });
    }
    return list;
  }, [activePrograms, programs, assignment.programId]);

  const companyOptions = useMemo(() => {
    const list = [{ k: '', l: 'Unassigned' }, ...activeCompanies.map((c) => ({ k: String(c.id), l: c.company_name }))];
    if (assignment.companyId && !list.some((o) => Number(o.k) === Number(assignment.companyId))) {
      const matched = companies.find((c) => Number(c.id) === Number(assignment.companyId));
      list.push({ k: String(assignment.companyId), l: matched ? `${matched.company_name} (Inactive)` : `Company #${assignment.companyId}` });
    }
    return list;
  }, [activeCompanies, companies, assignment.companyId]);

  const set = (key) => (value) => {
    setProfile((old) => ({ ...old, [key]: value }));
    setIssues((old) => ({ ...old, [key]: undefined }));
    setError('');
  };
  const setA = (key) => (value) => {
    setAssignment((old) => ({ ...old, [key]: value }));
    setError('');
  };
  const save = async () => {
    if (tab === 'profile') {
      const check = validateStudentProfileInput({ id: item.id, ...profile, activeTerm: Boolean(item.activeTerm) });
      if (!check.valid) {
        setIssues(check.issues);
        setError(check.error);
        return;
      }
      setIssues({});
      setBusy(true);
      setError('');
      try {
        await onProfileSave(check.value);
      } catch (cause) {
        setError(cause.message || 'Could not save student profile.');
      } finally {
        setBusy(false);
      }
      return;
    }

    const check = validateStudentAssignmentInput({ id: item.id, ...assignment, activeTerm: Boolean(item.activeTerm) });
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onAssignmentSave(check.value);
    } catch (cause) {
      setError(cause.message || 'Could not save student assignment.');
    } finally {
      setBusy(false);
    }
  };
  const ext = profile.nameExtensions;
  const setExt = (index, key, value) => {
    setProfile((old) => ({ ...old, nameExtensions: old.nameExtensions.map((row, at) => at === index ? { ...row, [key]: value } : row) }));
    setIssues((old) => ({ ...old, extensions: undefined }));
    setError('');
  };
  const optionsReady = optionsStatus === 'ready';
  return (
    <Sheet title="Student details" onClose={() => !busy && onClose()} footer={<Btn label={busy ? 'Saving…' : tab === 'profile' ? 'Save profile' : 'Save assignment'} disabled={busy || !optionsReady || (!item.activeTerm && tab === 'assignment')} onPress={save} />}>
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {optionsStatus === 'loading' ? <Notice tone="warn" icon="clock">Loading official student options. Changes are temporarily unavailable.</Notice> : null}
      {optionsStatus === 'error' ? <><Notice tone="bad" icon="alert-circle">{optionsError}</Notice><Btn small variant="ghost" label="Retry loading student options" disabled={busy} onPress={onRetryOptions} /></> : null}
      <Seg value={tab} onChange={(next) => { setTab(next); setError(''); setIssues({}); }} options={[{ k: 'profile', l: 'Profile' }, { k: 'assignment', l: 'Assignment' }]} />
      {tab === 'profile' ? (
        <>
          <Field label="First name" value={profile.firstName} onChangeText={set('firstName')} error={issues.name} maxLength={60} />
          <Field label="Middle name" value={profile.middleName} onChangeText={set('middleName')} maxLength={60} />
          <Field label="Last name" value={profile.lastName} onChangeText={set('lastName')} error={issues.name} maxLength={60} />
              <Text style={s.label}>NAME EXTENSIONS</Text>
          {ext.map((row, index) => (
            <Card key={`${row.type}-${index}`} style={{ marginBottom: 10 }}>
              <Seg value={row.type} onChange={(value) => setExt(index, 'type', value)} options={extensionTypes} />
              <Field label="Extension" value={row.value} onChangeText={(value) => setExt(index, 'value', value)} maxLength={50} />
              <Btn small variant="danger" label="Remove extension" onPress={() => { setProfile((old) => ({ ...old, nameExtensions: old.nameExtensions.filter((_, at) => at !== index) })); setIssues((old) => ({ ...old, extensions: undefined })); }} />
            </Card>
          ))}
          {issues.extensions ? <Text style={s.err}>⚠ {issues.extensions}</Text> : null}
          {ext.length < 10 ? <Btn small variant="ghost" icon="plus" label="Add name extension" onPress={() => setProfile((old) => ({ ...old, nameExtensions: [...old.nameExtensions, { type: 'NAME_SUFFIX', value: '' }] }))} style={{ marginBottom: 14 }} /> : null}
          <Field label="Student ID" value={profile.studentIdNo} onChangeText={set('studentIdNo')} error={issues.studentIdNo} autoCapitalize="characters" maxLength={30} />
          <Field label="Email (optional)" value={profile.email} onChangeText={set('email')} error={issues.email} autoCapitalize="none" keyboardType="email-address" maxLength={150} />
          <Field label="Contact number" value={profile.contactNumber} onChangeText={set('contactNumber')} error={issues.contactNumber} keyboardType="phone-pad" maxLength={20} />
          <Text style={s.label}>ASSIGNED PROGRAM</Text>
          {profileProgramOptions.length ? <Chips stack value={String(profile.programId)} onChange={(value) => set('programId')(Number(value))} options={profileProgramOptions} /> : <Notice tone="warn" icon="alert-circle">No academic programs available.</Notice>}
          {issues.programId ? <Text style={s.err}>⚠ {issues.programId}</Text> : null}
          <View style={{ height: 12 }} />
          <Text style={s.label}>YEAR LEVEL</Text>
      <Chips wrap value={profile.yearLevel || '4th Year'} onChange={set('yearLevel')} options={[
        { k: '1st Year', l: '1st Year' },
        { k: '2nd Year', l: '2nd Year' },
        { k: '3rd Year', l: '3rd Year' },
        { k: '4th Year', l: '4th Year' },
        { k: '5th Year', l: '5th Year' },
      ]} />
      {issues.yearLevel ? <Text style={s.err}>⚠ {issues.yearLevel}</Text> : null}
      <View style={{ height: 12 }} />
        </>
      ) : (
        <>
          <Notice icon="shield">Assignment changes preserve historical placements. The server selects the program coordinator and rejects inactive companies or invalid states.</Notice>
          {!item.activeTerm ? <Notice tone="warn" icon="alert-circle">No active academic term is configured, so assignment cannot be changed.</Notice> : null}
          <Text style={s.label}>ASSIGNED PROGRAM</Text>
          {assignmentProgramOptions.length ? <Chips stack value={String(assignment.programId)} onChange={(value) => setA('programId')(Number(value))} options={assignmentProgramOptions} /> : <Notice tone="warn" icon="alert-circle">No academic programs available.</Notice>}
          <View style={{ height: 12 }} />
          <Text style={s.label}>PARTNER COMPANY</Text>
          <Chips value={String(assignment.companyId)} onChange={(value) => setA('companyId')(value ? Number(value) : '')} options={companyOptions} />
          <View style={{ height: 12 }} />
          <Text style={s.label}>OJT STATUS</Text>
          <Chips value={assignment.ojtStatus} onChange={setA('ojtStatus')} options={ojtStatusOptions} />
          <View style={{ height: 12 }} />
          <Field label="Required training hours" value={assignment.requiredHours} onChangeText={setA('requiredHours')} keyboardType="numeric" maxLength={4} />
        </>
      )}
      <View style={{ height: 8 }} />
      {tab === 'profile' ? (item.users?.status === 'archived'
        ? <Btn small variant="ghost" label="Restore student" disabled={busy || !optionsReady} onPress={async () => { setBusy(true); try { await onRestore(item.id); } catch (cause) { setError(cause.message); } finally { setBusy(false); } }} />
        : confirmArchive
          ? <Btn small variant="danger" label="Confirm archive student" disabled={busy || !optionsReady} onPress={async () => { setBusy(true); try { await onArchive(item.id); } catch (cause) { setError(cause.message); } finally { setBusy(false); } }} />
          : <Btn small variant="danger" label="Archive student" disabled={busy || !optionsReady} onPress={() => setConfirmArchive(true)} />) : null}
    </Sheet>
  );
}
