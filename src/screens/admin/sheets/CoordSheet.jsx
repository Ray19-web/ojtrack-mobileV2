import React, { useMemo, useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Card, Chips, Field, Notice, Seg, Sheet } from '../../../components/index';
import { s } from '../../../theme/index';
const { COORDINATOR_ID_RE, normalizePersonName } = require('../../../lib/adminSetupValidation');
const { formatProgramChoiceLabel } = require('../../../lib/adminStudentValidation');

const extensionTypes = [
  { k: 'PROFESSIONAL_TITLE', l: 'Title' },
  { k: 'ACADEMIC_CREDENTIAL', l: 'Academic' },
  { k: 'PROFESSIONAL_CREDENTIAL', l: 'Professional' },
  { k: 'NAME_SUFFIX', l: 'Suffix' },
];

function parseFallbackName(raw, first, middle, last) {
  if (first || middle || last) return { firstName: first || '', middleName: middle || '', lastName: last || '' };
  const text = String(raw || '').trim();
  if (!text) return { firstName: '', middleName: '', lastName: '' };
  if (text.includes(',')) {
    const [l, rest = ''] = text.split(',').map((p) => p.trim());
    const parts = rest.split(/\s+/).filter(Boolean);
    return { firstName: parts[0] || '', middleName: parts.slice(1).join(' '), lastName: l };
  }
  const parts = text.split(/\s+/).filter(Boolean);
  return { firstName: parts[0] || '', middleName: parts.length > 2 ? parts.slice(1, -1).join(' ') : '', lastName: parts.length > 1 ? parts[parts.length - 1] : '' };
}

export function CoordSheet({ item, programs = [], existingCoordinators = [], onClose, onSave }) {
  const parsedName = useMemo(() => parseFallbackName(item.name, item.first_name, item.middle_name, item.last_name), [item.name, item.first_name, item.middle_name, item.last_name]);
  const [form, setForm] = useState({
    name: item.name || '', email: item.email || '', coordinatorIdNo: item.coordinator_id_no || '', department: item.department || '', contactNumber: item.contact_number || '',
    firstName: parsedName.firstName, middleName: parsedName.middleName, lastName: parsedName.lastName, nameExtensions: item.name_extensions || [],
  });
  const [issues, setIssues] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const programOptions = useMemo(() => {
    const active = programs.filter((program) => program.status === 'active').map((program) => ({ k: program.code, l: formatProgramChoiceLabel(program) }));
    if (form.department && !active.some((option) => option.k === form.department)) {
      const matched = programs.find((program) => program.code === form.department);
      active.unshift({ k: form.department, l: matched ? formatProgramChoiceLabel(matched, true) : `${form.department} (Inactive)` });
    }
    return active;
  }, [programs, form.department]);
  const set = (key) => (value) => { setForm((old) => ({ ...old, [key]: value })); setIssues((old) => ({ ...old, [key]: undefined })); };
  const setExtension = (index, key, value) => {
    setForm((old) => ({ ...old, nameExtensions: old.nameExtensions.map((extension, at) => at === index ? { ...extension, [key]: value } : extension) }));
    setIssues((old) => ({ ...old, extensions: undefined }));
  };
  const removeExtension = (index) => {
    setForm((old) => ({ ...old, nameExtensions: old.nameExtensions.filter((_, at) => at !== index) }));
    setIssues((old) => ({ ...old, extensions: undefined }));
  };
  const save = async () => {
    const nextIssues = {};
    const hasParts = Boolean(form.firstName.trim() || form.middleName.trim() || form.lastName.trim());
    const cleanIdNo = form.coordinatorIdNo.trim();
    if (hasParts && (!form.firstName.trim() || !form.lastName.trim())) nextIssues.name = 'Enter both first and last name.';
    if (!form.name.trim() && !hasParts) nextIssues.name = 'A coordinator name is required.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) nextIssues.email = 'Enter a valid contact email address.';
    if (!COORDINATOR_ID_RE.test(cleanIdNo)) nextIssues.coordinatorIdNo = 'Use up to 30 letters, numbers or hyphens.';
    else if (existingCoordinators.some((coord) => Number(coord.id) !== Number(item.id) && coord.coordinator_id_no?.trim().toLowerCase() === cleanIdNo.toLowerCase())) {
      nextIssues.coordinatorIdNo = 'That coordinator ID is already assigned.';
    }
    if (!form.department) nextIssues.department = 'Select an active academic program.';
    if (form.nameExtensions.some((extension) => !extension.type || !extension.value?.trim())) nextIssues.extensions = 'Every name extension needs a type and value.';
    if (Object.keys(nextIssues).length) { setIssues(nextIssues); return; }
    setBusy(true); setError('');
    const computedName = normalizePersonName({
      firstName: form.firstName,
      middleName: form.middleName,
      lastName: form.lastName,
      fallbackName: form.name,
    });
    const cleanExtensions = form.nameExtensions.map((extension) => ({ type: extension.type, value: extension.value.trim() }));
    try { await onSave({ id: item.id, ...form, name: computedName, nameExtensions: cleanExtensions }); }
    catch (cause) { setError(cause.message || 'Could not save coordinator details.'); }
    finally { setBusy(false); }
  };
  return <Sheet title="Edit coordinator" onClose={() => !busy && onClose()} footer={<Btn label={busy ? 'Saving…' : 'Save coordinator details'} disabled={busy} onPress={save} />}>
    {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
    <Card><Text style={s.label}>CURRENT RESPONSIBILITIES</Text><Text style={s.muted}>{item.student_count || 0} assigned students · {item.active_students || 0} active in OJT</Text></Card>
    <Text style={s.label}>PERSONAL DETAILS</Text>
    <Field label="First name" value={form.firstName} onChangeText={set('firstName')} error={issues.name} maxLength={60} autoCapitalize="characters" />
    <Field label="Middle name" value={form.middleName} onChangeText={set('middleName')} maxLength={60} autoCapitalize="characters" />
    <Field label="Last name" value={form.lastName} onChangeText={set('lastName')} maxLength={60} autoCapitalize="characters" />
    <Text style={s.label}>NAME EXTENSIONS</Text>
    {form.nameExtensions.map((extension, index) => <Card key={`${extension.type}-${index}`} style={{ marginBottom: 10 }}><Seg value={extension.type} onChange={(value) => setExtension(index, 'type', value)} options={extensionTypes} /><Field label="Extension" value={extension.value} onChangeText={(value) => setExtension(index, 'value', value)} maxLength={50} autoCapitalize="characters" /><Btn small variant="danger" label="Remove extension" onPress={() => removeExtension(index)} /></Card>)}
    {issues.extensions ? <Text style={s.err}>⚠ {issues.extensions}</Text> : null}
    {form.nameExtensions.length < 10 ? <Btn small variant="ghost" icon="plus" label="Add name extension" onPress={() => setForm((old) => ({ ...old, nameExtensions: [...old.nameExtensions, { type: 'NAME_SUFFIX', value: '' }] }))} style={{ marginBottom: 14 }} /> : null}
    <Text style={s.label}>WORK AND CONTACT DETAILS</Text>
    <Field label="Contact email" value={form.email} onChangeText={set('email')} error={issues.email} autoCapitalize="none" keyboardType="email-address" maxLength={150} hint="This does not change the sign-in email address." />
    <Field label="Coordinator ID" value={form.coordinatorIdNo} onChangeText={set('coordinatorIdNo')} error={issues.coordinatorIdNo} autoCapitalize="characters" maxLength={30} />
    <Field label="Phone / contact number" value={form.contactNumber} onChangeText={set('contactNumber')} keyboardType="phone-pad" maxLength={30} />
    <Text style={s.label}>ASSIGNED ACADEMIC PROGRAM</Text>
    {programOptions.length ? <Chips stack value={form.department} onChange={set('department')} options={programOptions} /> : <Notice tone="warn" icon="alert-circle">No active academic programs are available.</Notice>}
    {issues.department ? <Text style={s.err}>⚠ {issues.department}</Text> : null}
    <View style={{ height: 12 }} />
    <Notice icon="shield">Changing the assigned program can assign eligible unassigned students in that program. Passwords are never displayed or stored here.</Notice>
    <View style={{ height: 8 }} />
  </Sheet>;
}
