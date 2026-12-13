import React, { useState } from 'react';
import { ScrollView, View, Text } from 'react-native';
import { Btn, Pill, Check, Field, Notice, SearchBar, Sheet } from '../../../components/index';
import { s } from '../../../theme/index';
import { useApp } from '../../../context/AppContext';
import { TODAY, DATE_RE } from '../../../utils/dates';
import { supabase } from '../../../lib/supabase';

export function AssignSheet({ kind, templates = [], students = [], onClose, onAssigned }) {
  const { notify } = useApp();
  const [picked, setPicked] = useState([]);
  const [studs, setStuds] = useState([]);
  const [due, setDue] = useState('');
  const [e, setE] = useState({});
  const [tplSearch, setTplSearch] = useState('');
  const [stuSearch, setStuSearch] = useState('');
  const tplNeedle = tplSearch.trim().toLowerCase();
  const stuNeedle = stuSearch.trim().toLowerCase();
  const filteredTemplates = templates.filter((t) => !tplNeedle || String(t.title || '').toLowerCase().includes(tplNeedle));
  const filteredStudents = students.filter((x) => !stuNeedle || `${x.name || ''} ${x.student_id_no || ''} ${x.id || ''}`.toLowerCase().includes(stuNeedle));
  const has = () => false;
  const dupes = 0;
  const fresh = studs.length * picked.length;
  const [busy, setBusy] = useState(false);
  const go = async () => {
    const er = {};
    if (!picked.length) er.picked = 'Select at least one template.';
    if (!studs.length) er.studs = 'Select at least one student.';
    if (!DATE_RE.test(due)) er.due = 'Enter a deadline as YYYY-MM-DD.'; else if (due < TODAY) er.due = 'Deadline cannot be in the past.';
    if (Object.keys(er).length) { setE(er); return; }
    setBusy(true);
    try {
      const titles = templates.filter((t) => picked.includes(t.id)).map((t) => t.title);
      const { error: rpcErr } = await supabase.rpc('mobile_assign_reports', {
        p_titles: titles,
        p_student_ids: studs.map(Number),
        p_due_date: due,
      });
      if (rpcErr) throw new Error(rpcErr.message);
      onAssigned?.();
      onClose();
      notify(`${fresh} new assignment${fresh === 1 ? '' : 's'} created.`);
    } catch (cause) {
      setE({ due: cause.message || 'Could not assign reports.' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet title={`Assign ${kind === 'req' ? 'requirements' : 'reports'}`} onClose={() => !busy && onClose()} footer={<Btn label={busy ? 'Assigning…' : `Assign (${fresh} new)`} disabled={busy} onPress={go} />}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <Text style={s.label}>Templates ({picked.length} selected)</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Btn small variant="ghost" label="Select All" onPress={() => setPicked(filteredTemplates.map((t) => t.id))} />
          {picked.length > 0 ? <Btn small variant="ghost" label="Clear" onPress={() => setPicked([])} /> : null}
        </View>
      </View>
      <SearchBar value={tplSearch} onChange={setTplSearch} placeholder="Search templates..." />
      <ScrollView style={{ maxHeight: 170 }} nestedScrollEnabled>
        {filteredTemplates.length ? filteredTemplates.map((t) => (
          <View key={t.id} style={{ paddingVertical: 6 }}>
            <Check label={t.title} on={picked.includes(t.id)} onChange={() => { setE({}); setPicked((p) => (p.includes(t.id) ? p.filter((x) => x !== t.id) : [...p, t.id])); }} />
          </View>
        )) : <Text style={s.muted}>No matching templates.</Text>}
      </ScrollView>
      {e.picked ? <Text style={s.err}>⚠ {e.picked}</Text> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 6 }}>
        <Text style={s.label}>Students ({studs.length} selected)</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Btn small variant="ghost" label="Select All" onPress={() => setStuds(filteredStudents.map((x) => x.id))} />
          {studs.length > 0 ? <Btn small variant="ghost" label="Clear" onPress={() => setStuds([])} /> : null}
        </View>
      </View>
      <SearchBar value={stuSearch} onChange={setStuSearch} placeholder="Search student name or ID..." />
      <ScrollView style={{ maxHeight: 190 }} nestedScrollEnabled>
        {filteredStudents.length ? filteredStudents.map((x) => {
          const n = picked.filter((tid) => has(x.id, tid)).length;
          return (
            <View key={x.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 }}>
              <Check label={`${x.name}${x.student_id_no ? ` (${x.student_id_no})` : ''}`} on={studs.includes(x.id)} onChange={() => { setE({}); setStuds((p) => (p.includes(x.id) ? p.filter((y) => y !== x.id) : [...p, x.id])); }} />
              {n ? <Pill tone="warn" label={`Already has ${n}`} /> : null}
            </View>
          );
        }) : <Text style={s.muted}>No matching students.</Text>}
      </ScrollView>
      {e.studs ? <Text style={s.err}>⚠ {e.studs}</Text> : null}
      {dupes ? <Notice tone="warn" icon="alert-triangle">{dupes} existing assignment{dupes === 1 ? '' : 's'} detected. They will be skipped.</Notice> : null}
      <View style={{ height: 10 }} />
      <Field label="Deadline" value={due} onChangeText={(t) => { setDue(t); setE({}); }} error={e.due} hint="YYYY-MM-DD" />
    </Sheet>
  );
}
