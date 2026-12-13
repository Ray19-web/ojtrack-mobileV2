import React, { useState } from 'react';
import { View, Text, TextInput } from 'react-native';
import { Icon, Tap, Btn, Seg, Field, Sheet } from '../../../components/index';
import { C, s } from '../../../theme/index';

export function EvalFormSheet({ item, onClose, onSave }) {
  const [title, setTitle] = useState(item ? item.title : '');
  const [mode, setMode] = useState(item ? item.mode : 'percent');
  const [crit, setCrit] = useState(item ? item.criteria : [{ label: '', w: '' }]);
  const [e, setE] = useState('');
  const total = crit.reduce((a, c) => a + (Number(c.w) || 0), 0);
  const go = (status) => {
    if (!title.trim()) return setE('Title is required.');
    if (crit.some((c) => !c.label.trim() || !(Number(c.w) > 0))) return setE('Every criterion needs a name and a value above 0.');
    if (mode === 'percent' && total !== 100) return setE(`Percentage weights must total 100% (now ${total}%).`);
    onSave({ ...(item || {}), title: title.trim(), mode, criteria: crit, status }, status === 'published' ? 'Evaluation form published.' : 'Draft saved.');
  };
  return (
    <Sheet title={item ? 'Edit evaluation form' : 'New evaluation form'} onClose={onClose}
      footer={<><Btn label="Publish" onPress={() => go('published')} /><Btn variant="ghost" label="Save draft" onPress={() => go('draft')} /></>}>
      <Field label="Form title" value={title} onChangeText={(t) => { setTitle(t); setE(''); }} />
      <Text style={s.label}>Scoring</Text>
      <Seg value={mode} onChange={setMode} options={[{ k: 'percent', l: 'Percentage' }, { k: 'points', l: 'Points' }]} />
      <Text style={s.label}>Criteria · total {total}{mode === 'percent' ? '%' : ' pts'}</Text>
      {crit.map((c, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          <View style={[s.input, { flex: 1 }]}><TextInput value={c.label} placeholder="Criterion" placeholderTextColor={C.muted} accessibilityLabel={`Criterion ${i + 1}`} onChangeText={(t) => { setE(''); setCrit(crit.map((x, j) => (j === i ? { ...x, label: t } : x))); }} style={{ flex: 1, color: C.text, paddingVertical: 0 }} /></View>
          <View style={[s.input, { width: 70 }]}><TextInput value={c.w} keyboardType="numeric" placeholder={mode === 'percent' ? '%' : 'pts'} placeholderTextColor={C.muted} accessibilityLabel={`Value ${i + 1}`} onChangeText={(t) => { setE(''); setCrit(crit.map((x, j) => (j === i ? { ...x, w: t } : x))); }} style={{ flex: 1, color: C.text, paddingVertical: 0 }} /></View>
          {crit.length > 1 ? <Tap label="Remove criterion" onPress={() => setCrit(crit.filter((_, j) => j !== i))} style={{ justifyContent: 'center' }}><Icon name="trash-2" size={16} color={C.danger} /></Tap> : null}
        </View>
      ))}
      <Btn small variant="ghost" icon="plus" label="Add criterion" onPress={() => setCrit([...crit, { label: '', w: '' }])} />
      {e ? <Text style={[s.err, { marginTop: 10 }]}>⚠ {e}</Text> : null}
      <View style={{ height: 10 }} />
    </Sheet>
  );
}
