import React, { useEffect, useState } from 'react';
import { Image, Platform, View, Text } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { randomUUID } from 'expo-crypto';
import { Icon, Tap, Btn, Fab, Pill, PrivateImage, Chips, Field, Empty, Notice, Sheet, Screen } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { useForm } from '../../hooks/useForm';
import { TODAY, MONTHS, fmt, DATE_RE } from '../../utils/dates';
import { fetchJournalWorkspace, saveJournalEntry } from '../../lib/supabase';
import { uploadFeatureFile } from '../../lib/featureFiles';

const MAX_PROOF_BYTES = 2 * 1024 * 1024;

function mapJournalEntries(data) {
  return (data?.entries || []).map((entry) => ({
    id: entry.id,
    placementId: entry.placement_id || null,
    revisionId: entry.revision_id || entry.latest_revision_id || entry.revisions?.[0]?.id || null,
    attachmentId: entry.attachment_id || entry.latest_attachment_id || entry.revisions?.[0]?.attachment_id || null,
    date: entry.entry_date,
    text: entry.activities || '',
    learnings: entry.learnings || '',
    challenges: entry.challenges || '',
    hours: Number(entry.claimed_minutes || 0) / 60,
    status: entry.status,
    remarks: entry.review_notes,
  }));
}

function detectImageExtension(bytes) {
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) {
    return 'png';
  }
  if (bytes.length >= 2 && bytes[0] === 0xFF && bytes[1] === 0xD8) {
    return 'jpg';
  }
  return null;
}

export function StudentJournal() {
  const { store } = useApp();
  const [live, setLive] = useState(null);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [sheet, setSheet] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState('');

  const load = async () => {
    setError('');
    try {
      const data = await fetchJournalWorkspace();
      setSummary(data.summary || null);
      setLive(mapJournalEntries(data));
    } catch (cause) {
      setError(cause.message || 'Could not load journal entries.');
    }
  };

  useEffect(() => {
    let active = true;
    fetchJournalWorkspace()
      .then((data) => {
        if (active) {
          setSummary(data.summary || null);
          setLive(mapJournalEntries(data));
        }
      })
      .catch((cause) => {
        if (active) setError(cause.message || 'Could not load journal entries.');
      });
    return () => { active = false; };
  }, []);

  if (live === null && !error) return <Screen title="Journal"><Notice tone="warn" icon="clock">Loading your official journal entries…</Notice></Screen>;
  if (live === null) return <Screen title="Journal"><Notice tone="bad" icon="alert-circle">{error}</Notice></Screen>;

  const rows = live.filter((j) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return j.status === 'submitted' || j.status === 'pending';
    return j.status === filter;
  });

  const handleSave = async (value) => {
    setSaveError('');
    setBusy(true);
    const withTimeout = (promise, label, ms = 20000) => Promise.race([
      promise,
      new Promise((_, rej) => setTimeout(() => rej(new Error(`${label} timed out. Please try again.`)), ms)),
    ]);
    try {
      const placementId = Number(
        summary?.placement_id
        || live?.[0]?.placementId
        || store.liveDashboard?.placement_id
        || store.liveDashboard?.placementId
        || store.liveDashboard?.placement?.id
        || 0,
      );
      const activities = value.text.trim();
      const learnings = value.learnings.trim();
      const challenges = value.challenges.trim() || 'None';
      const journalDayId = sheet?.id || null;

      if (value.proof) {
        if (placementId <= 0) throw new Error('Active placement ID not found for proof upload.');
        await withTimeout(
          uploadFeatureFile({
            kind: 'journal',
            target: placementId,
            context: { date: value.date, journal_day_id: journalDayId },
            requestId: randomUUID(),
            name: value.proof.name,
            bytes: value.proof.bytes,
            fields: {
              activities,
              learnings,
              challenges,
              minutes: 0,
            },
          }),
          'Uploading journal and proof image',
          60000,
        );
      } else {
        await withTimeout(
          saveJournalEntry({
            placementId: placementId > 0 ? placementId : null,
            date: value.date,
            activities,
            learnings,
            challenges,
            minutes: 0,
            journalDayId,
          }),
          'Saving journal entry',
        );
      }

      await withTimeout(load(), 'Refreshing journal list');
      setSheet(null);
    } catch (cause) {
      setSaveError(cause.message || 'Journal entry could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      title="Journal"
      fab={<Fab label="Add" icon="plus" onPress={() => { setSaveError(''); setSheet({ date: TODAY, text: '', learnings: '', challenges: '' }); }} />}
    >
      <Text style={s.h1}>Daily journal</Text>
      <Chips wrap={false} value={filter} onChange={setFilter} options={[{ k: 'all', l: 'All' }, { k: 'pending', l: 'Pending' }, { k: 'approved', l: 'Approved' }, { k: 'returned', l: 'Needs revision' }]} />
      <View style={{ height: 14 }} />
      {rows.length ? rows.map((j) => (
        <Tap key={j.id} label={`Journal ${fmt(j.date)}`} onPress={() => { setSaveError(''); setSheet(j); }} style={s.card}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={[s.iconBox, { width: 48, height: 52 }]}>
              <Text style={{ color: C.navy, fontWeight: '800', fontSize: 18 }}>{j.date.slice(8)}</Text>
              <Text style={s.muted}>{MONTHS[Number(j.date.slice(5, 7)) - 1]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontSize: 14, lineHeight: 20 }} numberOfLines={2}>{j.text}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 8 }}>
                <Icon name="image" size={13} color={j.attachmentId ? C.navy : C.muted} />
                <Text style={j.attachmentId ? { fontSize: 12, fontWeight: '600', color: C.navy } : s.muted}>
                  {j.attachmentId ? 'Proof image attached' : 'No proof image'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Pill status={j.status} />
                <Icon name={j.status === 'approved' ? 'lock' : 'edit-2'} size={14} color={C.muted} />
              </View>
              {j.status === 'returned' && j.remarks ? <Text style={{ color: C.danger, fontSize: 12.5, marginTop: 8 }}>Coordinator: {j.remarks}</Text> : null}
            </View>
          </View>
        </Tap>
      )) : <Empty icon="book-open" title="No entries" text="Entries with this status will appear here." />}
      {sheet ? (
        <JournalSheet
          entry={sheet.id ? sheet : null}
          saveError={saveError}
          onClose={() => { setSaveError(''); setBusy(false); setSheet(null); }}
          onSave={handleSave}
          busy={busy}
        />
      ) : null}
    </Screen>
  );
}

export function JournalSheet({ entry, onClose, onSave, busy, saveError }) {
  const locked = Boolean(entry && entry.status !== 'returned' && entry.status !== 'draft');
  const f = useForm({
    date: entry ? entry.date : TODAY,
    text: entry ? entry.text : '',
    learnings: entry ? entry.learnings : '',
    challenges: entry ? entry.challenges : '',
  });
  const [proof, setProof] = useState(null);
  const [proofErr, setProofErr] = useState('');

  const pickProof = async () => {
    setProofErr('');
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      const buffer = Platform.OS === 'web' && asset.file
        ? await asset.file.arrayBuffer()
        : await (await fetch(asset.uri)).arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (bytes.byteLength <= 0 || bytes.byteLength > MAX_PROOF_BYTES) {
        setProofErr('Choose a JPG or PNG image up to 2 MB.');
        return;
      }
      const ext = detectImageExtension(bytes);
      if (!ext) {
        setProofErr('Unsupported image format. Please choose a JPG or PNG image.');
        return;
      }
      const rawName = (Platform.OS === 'web' && asset.file?.name) || asset.fileName || `journal-proof-${Date.now()}.${ext}`;
      const cleanBase = rawName.replace(/[\\/:*?"<>|]/g, '_').replace(/\.[^.]+$/, '') || `journal-proof-${Date.now()}`;
      const name = `${cleanBase}.${ext}`;
      setProof({ name, bytes: buffer, uri: asset.uri });
    } catch (cause) {
      setProofErr(cause.message || 'Could not select proof image.');
    }
  };

  const save = () => {
    const e = {};
    if (!DATE_RE.test(f.v.date)) e.date = 'Use YYYY-MM-DD.';
    else if (f.v.date > TODAY) e.date = 'Date cannot be in the future.';
    if (f.v.text.trim().length < 10) e.text = 'Describe your activities (at least 10 characters).';
    if (!f.v.learnings.trim()) e.learnings = 'Share what you learned today.';
    if (Object.keys(e).length) { f.setE(e); return; }
    onSave({
      ...(entry || {}),
      date: f.v.date,
      text: f.v.text.trim(),
      learnings: f.v.learnings.trim(),
      challenges: f.v.challenges.trim(),
      hours: 0,
      status: 'pending',
      remarks: undefined,
      proof,
    });
  };

  return (
    <Sheet
      title={locked ? 'Journal entry' : entry ? 'Edit journal entry' : 'New journal entry'}
      onClose={onClose}
      footer={locked ? null : <Btn label={busy ? 'Saving…' : 'Save entry'} disabled={busy} onPress={save} />}
    >
      {saveError ? <Text style={[s.err, { marginBottom: 8 }]}>⚠ {saveError}</Text> : null}
      {locked ? (
        <Notice tone={entry.status === 'approved' ? 'ok' : 'warn'} icon="lock">
          {entry.status === 'approved' ? 'Approved entries are protected.' : 'Entries under review cannot be edited.'}
        </Notice>
      ) : null}
      <Field label="Date" value={f.v.date} onChangeText={f.set('date')} error={f.e.date} readOnly={locked} hint="YYYY-MM-DD" />
      <Field label="Activity description" multiline value={f.v.text} onChangeText={f.set('text')} error={f.e.text} readOnly={locked} />
      <Field label="What did you learn?" multiline value={f.v.learnings} onChangeText={f.set('learnings')} error={f.e.learnings} readOnly={locked} />
      <Field label="Challenges (optional)" multiline value={f.v.challenges} onChangeText={f.set('challenges')} readOnly={locked} />
      {entry ? (
        <View style={{ marginTop: 6, marginBottom: 8 }}>
          <Text style={s.label}>Proof image</Text>
          {entry.attachmentId && entry.revisionId ? (
            <PrivateImage kind="journal" target={entry.revisionId} filename="Journal proof image" />
          ) : (
            <Text style={s.muted}>No proof image attached.</Text>
          )}
        </View>
      ) : null}
      {!locked ? (
        <View style={{ marginTop: 6, marginBottom: 8 }}>
          <Text style={s.label}>{entry ? 'Replace proof image (optional)' : 'Proof image (optional)'}</Text>
          {proof ? (
            <View style={{ marginBottom: 8, gap: 8 }}>
              {proof.uri ? (
                <Image
                  source={{ uri: proof.uri }}
                  style={{ width: '100%', height: 180, borderRadius: 12, backgroundColor: C.surface2 }}
                  resizeMode="contain"
                />
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: 10, backgroundColor: C.surface2 }}>
                <Text style={{ fontSize: 13, color: C.text, flex: 1 }} numberOfLines={1}>{proof.name}</Text>
                <Btn small variant="ghost" label="Remove" onPress={() => setProof(null)} />
              </View>
            </View>
          ) : null}
          {proofErr ? <Text style={[s.err, { marginBottom: 6 }]}>⚠ {proofErr}</Text> : null}
          <Btn variant="ghost" icon="image" label={proof ? 'Change proof image' : 'Attach proof image (JPG/PNG)'} onPress={pickProof} />
        </View>
      ) : null}
    </Sheet>
  );
}
