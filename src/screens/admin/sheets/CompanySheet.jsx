import React, { useEffect, useState } from 'react';
import { Platform, Linking, Text, View } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { supabase } from '../../../lib/supabase';
import * as DocumentPicker from 'expo-document-picker';
import { randomUUID } from 'expo-crypto';
import { Btn, Card, Field, Notice, Seg, Sheet } from '../../../components/index';
import { s } from '../../../theme/index';
import { downloadFeatureFile, uploadFeatureFile } from '../../../lib/featureFiles';
const { normalizePersonName } = require('../../../lib/adminSetupValidation');

const extensionTypes = [
  { k: 'PROFESSIONAL_TITLE', l: 'Title' }, { k: 'ACADEMIC_CREDENTIAL', l: 'Academic' }, { k: 'PROFESSIONAL_CREDENTIAL', l: 'Professional' }, { k: 'NAME_SUFFIX', l: 'Suffix' },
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

export function CompanySheet({ item, onClose, onSave, onMoaSaved }) {
  const [tab, setTab] = useState('details');
  const parsedSup = parseFallbackName(item.supervisor_name, item.supervisor_first_name, item.supervisor_middle_name, item.supervisor_last_name);
  const [form, setForm] = useState({
    companyName: item.company_name || '', location: item.location || '', supervisorName: item.supervisor_name || '', supervisorFirstName: parsedSup.firstName, supervisorMiddleName: parsedSup.middleName, supervisorLastName: parsedSup.lastName, supervisorNameExtensions: item.supervisor_name_extensions || [], contactNumber: item.contact_number || '', status: item.status || 'active',
  });
  const [issues, setIssues] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [moa, setMoa] = useState(null);
  const [moaBusy, setMoaBusy] = useState(false);
  const [moaSuccess, setMoaSuccess] = useState('');
  const [currentMoaName, setCurrentMoaName] = useState(item.moa_filename || '');
  useEffect(() => {
    let active = true;
    supabase.rpc('mobile_get_company_moa', { p_company_id: Number(item.id) })
      .then(({ data }) => { if (active && data?.filename) setCurrentMoaName(data.filename); })
      .catch(() => {});
    return () => { active = false; };
  }, [item.id]);
  const set = (key) => (value) => { setForm((old) => ({ ...old, [key]: value })); setIssues((old) => ({ ...old, [key]: undefined })); };
  const setExtension = (index, key, value) => {
    setForm((old) => ({ ...old, supervisorNameExtensions: old.supervisorNameExtensions.map((extension, at) => at === index ? { ...extension, [key]: value } : extension) }));
    setIssues((old) => ({ ...old, extensions: undefined }));
  };
  const removeExtension = (index) => {
    setForm((old) => ({ ...old, supervisorNameExtensions: old.supervisorNameExtensions.filter((_, at) => at !== index) }));
    setIssues((old) => ({ ...old, extensions: undefined }));
  };
  const save = async () => {
    const nextIssues = {};
    const hasParts = Boolean(form.supervisorFirstName.trim() || form.supervisorMiddleName.trim() || form.supervisorLastName.trim());
    if (form.companyName.trim().length < 2) nextIssues.companyName = 'Enter a company name (at least 2 characters).';
    if (hasParts && (!form.supervisorFirstName.trim() || !form.supervisorLastName.trim())) nextIssues.supervisorName = 'Enter both first and last supervisor names.';
    if (form.supervisorNameExtensions.length && !hasParts && !form.supervisorName.trim()) nextIssues.supervisorName = 'Enter a supervisor name before adding an extension.';
    if (form.supervisorNameExtensions.some((extension) => !extension.type || !extension.value?.trim())) nextIssues.extensions = 'Every name extension needs a type and value.';
    if (Object.keys(nextIssues).length) { setIssues(nextIssues); return; }
    setBusy(true); setError('');
    const computedSupervisorName = normalizePersonName({
      firstName: form.supervisorFirstName,
      middleName: form.supervisorMiddleName,
      lastName: form.supervisorLastName,
      fallbackName: form.supervisorName,
    });
    const cleanExtensions = form.supervisorNameExtensions.map((extension) => ({ type: extension.type, value: extension.value.trim() }));
    try { await onSave({ id: item.id, ...form, supervisorName: computedSupervisorName, supervisorNameExtensions: cleanExtensions }); }
    catch (cause) { setError(cause.message || 'Could not save company details.'); }
    finally { setBusy(false); }
  };
  const chooseMoa = async () => {
    setMoaSuccess('');
    setError('');
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], copyToCacheDirectory: true });
      if (result.canceled) return;
      const asset = result.assets?.[0];
      const size = typeof asset?.size === 'number' ? asset.size : (asset?.file?.size ?? null);
      if (!asset || !/\.(pdf|docx?)$/i.test(asset.name || '') || (size !== null && size > 10 * 1024 * 1024)) {
        setError('Choose a PDF, DOC, or DOCX MOA up to 10 MB.');
        return;
      }
      setMoa({ name: asset.name, uri: asset.uri, file: asset.file || null, requestId: randomUUID() });
    } catch (cause) {
      setError(cause.message || 'Could not open file picker.');
    }
  };
  const uploadMoa = async () => {
    if (!moa) return;
    setMoaBusy(true); setError(''); setMoaSuccess('');
    try {
      const bytes = moa.file ? await moa.file.arrayBuffer() : await (await fetch(moa.uri)).arrayBuffer();
      const arr = new Uint8Array(bytes);
      let binary = '';
      for (let i = 0; i < arr.length; i += 8192) {
        binary += String.fromCharCode(...arr.subarray(i, i + 8192));
      }
      const ext = (moa.name.split('.').pop() || 'pdf').toLowerCase();
      const mime = ext === 'pdf' ? 'application/pdf' : ext === 'docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/msword';
      const dataUrl = `data:${mime};base64,${btoa(binary)}`;
      const { error: rpcErr } = await supabase.rpc('mobile_save_company_moa', {
        p_company_id: Number(item.id),
        p_filename: moa.name,
        p_data_url: dataUrl,
      });
      if (rpcErr) throw new Error(rpcErr.message);
      setCurrentMoaName(moa.name);
      setMoa(null);
      setMoaSuccess('MOA uploaded and linked to this company.');
      onMoaSaved?.();
    } catch (cause) {
      setError(cause.message || 'Could not upload MOA.');
    } finally {
      setMoaBusy(false);
    }
  };
  const openMoa = async () => {
    setMoaBusy(true); setError('');
    try {
      const { data: saved, error: rpcErr } = await supabase.rpc('mobile_get_company_moa', { p_company_id: Number(item.id) });
      if (!rpcErr && saved?.data_url) {
        if (Platform.OS === 'web' && typeof document !== 'undefined') {
          const a = document.createElement('a');
          a.href = saved.data_url;
          a.download = saved.filename || 'company-moa.pdf';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } else {
          const safeName = String(saved.filename || 'company-moa.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
          const b64 = String(saved.data_url).split(',')[1] || '';
          const fileUri = `${FileSystem.cacheDirectory}${safeName}`;
          await FileSystem.writeAsStringAsync(fileUri, b64, { encoding: FileSystem.EncodingType.Base64 });
          const canShare = await Sharing.isAvailableAsync();
          if (!canShare) throw new Error('File sharing is not available on this device.');
          await Sharing.shareAsync(fileUri, {
            mimeType: safeName.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream',
            dialogTitle: safeName,
            UTI: safeName.toLowerCase().endsWith('.pdf') ? 'com.adobe.pdf' : undefined,
          });
        }
        return;
      }
      const file = await downloadFeatureFile('company_moa', item.id);
      await Linking.openURL(file.url);
    } catch (cause) {
      setError(cause.message || 'No current MOA is available.');
    } finally {
      setMoaBusy(false);
    }
  };
  return <Sheet title="Edit company" onClose={() => !busy && !moaBusy && onClose()} footer={tab === 'details' ? <Btn label={busy ? 'Saving…' : 'Save company details'} disabled={busy || moaBusy} onPress={save} /> : null}>
    <Seg value={tab} onChange={setTab} options={[{ k: 'details', l: 'Details' }, { k: 'moa', l: 'MOA' }]} />
    {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
    {tab === 'details' ? (
      <>
        <Card><Text style={s.label}>CURRENT PARTNERSHIP</Text><Text style={s.muted}>{item.trainee_count || 0} trainees · {item.active_trainees || 0} active in OJT</Text><Text style={[s.muted, { marginTop: 4 }]}>Account email: {item.email || 'Not available'}</Text></Card>
        <Field label="Company / organization name" value={form.companyName} onChangeText={set('companyName')} error={issues.companyName} maxLength={100} />
        <Field label="Workplace location" value={form.location} onChangeText={set('location')} maxLength={200} />
        <Text style={s.label}>SUPERVISOR DETAILS</Text>
        <Field label="First name" value={form.supervisorFirstName} onChangeText={set('supervisorFirstName')} error={issues.supervisorName} maxLength={60} autoCapitalize="characters" />
        <Field label="Middle name" value={form.supervisorMiddleName} onChangeText={set('supervisorMiddleName')} maxLength={60} autoCapitalize="characters" />
        <Field label="Last name" value={form.supervisorLastName} onChangeText={set('supervisorLastName')} maxLength={60} autoCapitalize="characters" />
        <Text style={s.label}>NAME EXTENSIONS</Text>
        {form.supervisorNameExtensions.map((extension, index) => <Card key={`${extension.type}-${index}`} style={{ marginBottom: 10 }}><Seg value={extension.type} onChange={(value) => setExtension(index, 'type', value)} options={extensionTypes} /><Field label="Extension" value={extension.value} onChangeText={(value) => setExtension(index, 'value', value)} maxLength={50} autoCapitalize="characters" /><Btn small variant="danger" label="Remove extension" onPress={() => removeExtension(index)} /></Card>)}
        {issues.extensions ? <Text style={s.err}>⚠ {issues.extensions}</Text> : null}
        {form.supervisorNameExtensions.length < 10 ? <Btn small variant="ghost" icon="plus" label="Add name extension" onPress={() => setForm((old) => ({ ...old, supervisorNameExtensions: [...old.supervisorNameExtensions, { type: 'NAME_SUFFIX', value: '' }] }))} style={{ marginBottom: 14 }} /> : null}
        <Field label="Phone / contact number" value={form.contactNumber} onChangeText={set('contactNumber')} keyboardType="phone-pad" maxLength={20} />
        <Text style={s.label}>PARTNERSHIP STATUS</Text>
        <Seg value={form.status} onChange={set('status')} options={[{ k: 'active', l: 'Active' }, { k: 'inactive', l: 'Inactive' }]} />
      </>
    ) : (
      <>
        <Text style={s.label}>MEMORANDUM OF AGREEMENT</Text>
        <Card>
          <Text style={s.muted}>Private partnership document for {form.companyName || 'this company'} only.</Text>
          {currentMoaName ? (
            <Notice tone="ok" icon="file-text">Current MOA: {currentMoaName}</Notice>
          ) : (
            <Text style={[s.muted, { marginTop: 6 }]}>No MOA uploaded yet.</Text>
          )}
          {moaSuccess ? <Notice tone="ok" icon="check">{moaSuccess}</Notice> : null}
          {currentMoaName ? <Btn small variant="ghost" label={moaBusy ? 'Opening…' : 'Open current MOA'} disabled={moaBusy || busy} onPress={openMoa} style={{ marginTop: 10 }} /> : null}
          <Btn small variant="ghost" label={currentMoaName ? 'Replace MOA file' : 'Choose MOA file'} disabled={moaBusy || busy} onPress={chooseMoa} style={{ marginTop: 10 }} />
          {moa ? (
            <>
              <Text style={[s.muted, { marginTop: 8 }]}>Selected: {moa.name}</Text>
              <Btn small label={moaBusy ? 'Uploading…' : (currentMoaName ? 'Upload & Replace MOA' : 'Upload MOA')} disabled={moaBusy || busy} onPress={uploadMoa} style={{ marginTop: 10 }} />
            </>
          ) : null}
        </Card>
        <Notice icon="shield">MOA documents are stored privately for this company and opened via authorized links.</Notice>
      </>
    )}
    <View style={{ height: 8 }} />
  </Sheet>;
}
