import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Btn, Check, Field, Notice, SearchBar, Sheet } from '../../../components/index';
import { s } from '../../../theme/index';
import { addRequirementTemplates, archiveRequirementTemplate, assignRequirements, editRequirementTemplate } from '../../../lib/requirements';

const dateIsValid = (value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value);

export function RequirementAuthoringSheet({ mode, template, authoring, onClose, onChanged }) {
  const [names, setNames] = useState('');
  const [name, setName] = useState(template?.name || '');
  const [description, setDescription] = useState(template?.description || '');
  const [deadline, setDeadline] = useState('');
  const [templateIds, setTemplateIds] = useState([]);
  const [studentIds, setStudentIds] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [reqSearch, setReqSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const templates = authoring.templates;
  const students = authoring.students;
  const reqNeedle = reqSearch.trim().toLowerCase();
  const studentNeedle = studentSearch.trim().toLowerCase();
  const filteredTemplates = templates.filter((t) => !reqNeedle || `${t.name || ''} ${t.description || ''}`.toLowerCase().includes(reqNeedle));
  const filteredStudents = students.filter((st) => !studentNeedle || `${st.name || ''} ${st.student_id_no || ''} ${st.program || ''}`.toLowerCase().includes(studentNeedle));
  const selectedTemplates = useMemo(() => templates.filter((item) => templateIds.includes(item.id)), [templates, templateIds]);
  const toggle = (setter, id) => setter((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);
  const work = async (action) => {
    setBusy(true); setError('');
    try { await action(); } catch (reason) { setError(reason.message || 'Could not save this change.'); } finally { setBusy(false); }
  };
  const saveAdd = () => {
    const cleaned = names.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
    if (!cleaned.length) { setError('Enter at least one requirement name, one per line.'); return; }
    work(async () => { await addRequirementTemplates(cleaned, description); await onChanged(); onClose(); });
  };
  const saveEdit = () => {
    if (!name.trim()) { setError('Requirement name is required.'); return; }
    work(async () => { await editRequirementTemplate(template, name, description); await onChanged(); onClose(); });
  };
  const archive = () => work(async () => { await archiveRequirementTemplate(template.id); await onChanged(); onClose(); });
  const send = () => {
    if (!templateIds.length || !studentIds.length) { setError('Select at least one requirement and one student.'); return; }
    if (!dateIsValid(deadline)) { setError('Use YYYY-MM-DD for the deadline.'); return; }
    work(async () => {
      await assignRequirements(templateIds, studentIds, deadline.trim());
      await onChanged();
      onClose();
    });
  };
  const title = mode === 'add' ? 'New requirement template' : mode === 'edit' ? 'Edit requirement template' : 'Assign requirements';
  return (
    <Sheet title={title} onClose={busy ? () => {} : onClose} footer={mode === 'add' ? <Btn label={busy ? 'Creating…' : 'Create template'} disabled={busy} onPress={saveAdd} /> : mode === 'edit' ? <><Btn label={busy ? 'Saving…' : 'Save as next version'} disabled={busy} onPress={saveEdit} /><Btn variant={confirmArchive ? 'danger' : 'ghost'} label={confirmArchive ? 'Confirm archive' : 'Archive template'} disabled={busy} onPress={() => confirmArchive ? archive() : setConfirmArchive(true)} /></> : <Btn label={busy ? 'Assigning…' : 'Assign to selected students'} disabled={busy} onPress={send} />}>
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {mode === 'add' ? <><Field label="Requirement names" multiline value={names} onChangeText={setNames} hint="Enter one requirement on each line." /><Field label="Instructions" multiline value={description} onChangeText={setDescription} /></> : null}
      {mode === 'edit' ? <><Notice icon="layers">Saving creates a new version. Existing student assignments remain unchanged.</Notice><Field label="Requirement name" value={name} onChangeText={setName} /><Field label="Instructions" multiline value={description} onChangeText={setDescription} /></> : null}
      {mode === 'assign' ? <>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <Text style={s.label}>Requirements ({templateIds.length} selected)</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Btn small variant="ghost" label="Select All" onPress={() => setTemplateIds(filteredTemplates.map((t) => t.id))} />
            {templateIds.length > 0 ? <Btn small variant="ghost" label="Clear" onPress={() => setTemplateIds([])} /> : null}
          </View>
        </View>
        <SearchBar value={reqSearch} onChange={setReqSearch} placeholder="Search requirements..." />
        <ScrollView style={{ maxHeight: 170 }} nestedScrollEnabled>
          {filteredTemplates.length ? filteredTemplates.map((item) => (
            <View key={item.id} style={{ paddingVertical: 6 }}>
              <Check label={`${item.name} · v${item.version_no}`} on={templateIds.includes(item.id)} onChange={() => { setError(''); toggle(setTemplateIds, item.id); }} />
            </View>
          )) : <Text style={s.muted}>No matching templates.</Text>}
        </ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 6 }}>
          <Text style={s.label}>Students ({studentIds.length} selected)</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Btn small variant="ghost" label="Select All" onPress={() => {
              const eligible = filteredStudents.filter((st) => !(selectedTemplates.length > 0 && selectedTemplates.every((item) => (st.assigned_definition_ids || []).includes(item.id))));
              setStudentIds(eligible.map((st) => st.id));
            }} />
            {studentIds.length > 0 ? <Btn small variant="ghost" label="Clear" onPress={() => setStudentIds([])} /> : null}
          </View>
        </View>
        <SearchBar value={studentSearch} onChange={setStudentSearch} placeholder="Search student name or ID..." />
        <ScrollView style={{ maxHeight: 190 }} nestedScrollEnabled>
          {filteredStudents.length ? filteredStudents.map((student) => {
            const hasAll = selectedTemplates.length > 0 && selectedTemplates.every((item) => (student.assigned_definition_ids || []).includes(item.id));
            return (
              <View key={student.id} style={{ paddingVertical: 6, opacity: hasAll ? 0.55 : 1 }}>
                <Check label={`${student.name} (${student.student_id_no})${hasAll ? ' — already assigned' : ''}`} on={studentIds.includes(student.id)} disabled={hasAll} onChange={() => { setError(''); toggle(setStudentIds, student.id); }} />
              </View>
            );
          }) : <Text style={s.muted}>No matching students.</Text>}
        </ScrollView>
        <View style={{ height: 8 }} /><Field label="Deadline (optional)" value={deadline} onChangeText={(value) => { setDeadline(value); setError(''); }} hint="YYYY-MM-DD" />
      </> : null}
    </Sheet>
  );
}
