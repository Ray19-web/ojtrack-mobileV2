import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Check, Sheet } from '../../../components/index';
import { s } from '../../../theme/index';
import { useApp } from '../../../context/AppContext';
import { COMPANIES } from '../../../data/admin';

export function SendSheet({ form, onClose }) {
  const { notify } = useApp();
  const [pick, setPick] = useState([]);
  const [err, setErr] = useState('');
  return (
    <Sheet title="Send to companies" onClose={onClose} footer={<Btn label="Send form" onPress={() => { if (!pick.length) { setErr('Select at least one company.'); return; } onClose(); notify(`“${form.title}” sent to ${pick.length} compan${pick.length === 1 ? 'y' : 'ies'}.`); }} />}>
      {COMPANIES.filter((c) => c.status === 'active').map((c) => <View key={c.id} style={{ paddingVertical: 8 }}><Check label={c.name} on={pick.includes(c.id)} onChange={() => { setErr(''); setPick((p) => (p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id])); }} /></View>)}
      {err ? <Text style={s.err}>⚠ {err}</Text> : null}
    </Sheet>
  );
}
