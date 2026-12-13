import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Chips, Field, Notice, Sheet } from '../../../components/index';
import { s } from '../../../theme/index';
import { useForm } from '../../../hooks/useForm';
const { validateTermInput } = require('../../../lib/adminSetupValidation');

const semesters = [{ k: '1st', l: '1st Semester' }, { k: '2nd', l: '2nd Semester' }, { k: 'summer', l: 'Summer' }];

export function TermSheet({ term, onClose, onSave }) {
  const f = useForm({ year: String(term?.academic_year_start || new Date().getFullYear()), semester: term?.semester || '1st', startsOn: term?.starts_on || '', endsOn: term?.ends_on || '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const parsedYear = Number(String(f.v.year || '').trim());
  const yearEnd = String(f.v.year || '').trim() && Number.isInteger(parsedYear) ? String(parsedYear + 1) : '—';
  const save = async () => {
    const check = validateTermInput(f.v);
    if (!check.valid) { f.setE(check.issues); return; }
    setBusy(true); setError('');
    try { await onSave({ id: term?.id || null, ...check.value }); }
    catch (cause) { setError(cause.message || 'Could not save the academic term.'); }
    finally { setBusy(false); }
  };
  const active = term?.status === 'active';
  return <Sheet title={term ? active ? 'Adjust active-term dates' : 'Edit draft term' : 'New academic term'} onClose={() => !busy && onClose()} footer={<Btn label={busy ? 'Saving…' : term ? 'Save term' : 'Create draft term'} disabled={busy} onPress={save} />}>
    {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
    <Notice icon="info">New terms are drafts. Only a draft can be activated; closed terms cannot be changed.</Notice>
    <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Field label="Academic year start" keyboardType="numeric" value={f.v.year} onChangeText={f.set('year')} error={f.e.year} readOnly={active} maxLength={4} /></View><View style={{ flex: 1 }}><Field label="Academic year end" value={yearEnd} readOnly /></View></View>
    <Text style={s.label}>Semester</Text>{active ? <Notice tone="warn" icon="lock">{semesters.find((item) => item.k === f.v.semester)?.l} is fixed for the active term. Only its dates can be adjusted.</Notice> : <Chips value={f.v.semester} onChange={f.set('semester')} options={semesters} />}
    <View style={{ height: 12 }} />
    <Field label="Term start (optional)" value={f.v.startsOn} onChangeText={f.set('startsOn')} error={f.e.startsOn} hint="YYYY-MM-DD" maxLength={10} />
    <Field label="Term end (optional)" value={f.v.endsOn} onChangeText={f.set('endsOn')} error={f.e.endsOn} hint="YYYY-MM-DD" maxLength={10} />
  </Sheet>;
}
