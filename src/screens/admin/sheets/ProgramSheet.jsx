import React, { useState } from 'react';
import { Btn, Field, Notice, Seg, Sheet } from '../../../components/index';
import { useForm } from '../../../hooks/useForm';
const { validateProgramInput } = require('../../../lib/adminSetupValidation');

export function ProgramSheet({ item, programs = [], onClose, onSave }) {
  const f = useForm({ code: item?.code || '', name: item?.name || '', status: item?.status || 'active' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async () => {
    const check = validateProgramInput({ id: item?.id || null, code: f.v.code, name: f.v.name, status: f.v.status }, programs);
    if (!check.valid) { f.setE(check.issues); return; }
    setBusy(true); setError('');
    try { await onSave(check.value); }
    catch (cause) { setError(cause.message || 'Could not save the program.'); }
    finally { setBusy(false); }
  };
  return <Sheet title={item ? 'Edit program' : 'New program'} onClose={() => !busy && onClose()} footer={<Btn label={busy ? 'Saving…' : 'Save program'} disabled={busy} onPress={save} />}>
    {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
    <Field label="Program code" value={f.v.code} onChangeText={f.set('code')} error={f.e.code} autoCapitalize="characters" maxLength={20} />
    <Field label="Program name" value={f.v.name} onChangeText={f.set('name')} error={f.e.name} maxLength={120} />
    <Seg value={f.v.status} onChange={f.set('status')} options={[{ k: 'active', l: 'Active' }, { k: 'inactive', l: 'Inactive' }]} />
  </Sheet>;
}
