import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Platform, View, Text } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { randomUUID } from 'expo-crypto';
import { Avatar, Tap, Btn, Chips, Fab, Field, Icon, IconBtn, Empty, Sheet, Screen, SearchBar, Notice } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp, usePersist } from '../../context/AppContext';
import { useForm } from '../../hooks/useForm';
import { fmt } from '../../utils/dates';
import { opts } from '../../utils/format';
import { fetchAnnouncementsWorkspace, supabase } from '../../lib/supabase';
import { archiveAnnouncement, createAnnouncement, fetchArchivedAnnouncements, restoreAnnouncement, updateAnnouncement } from '../../lib/announcements';
import { attachAnnouncementFile, downloadFeatureFile } from '../../lib/featureFiles';
const { announcementAudienceLabel } = require('../../lib/announcementAudience');
const {
  announcementFeedContainsId,
  announcementMatchesAudienceFilter,
  announcementsMissingFromFeed,
  confirmedAnnouncementStoreKey,
  confirmedAnnouncementRow,
  mergeConfirmedAnnouncementRows,
} = require('../../lib/announcementVisibility');

const getAnnouncementAttachments = (a) => {
  if (Array.isArray(a?.attachments) && a.attachments.length) return a.attachments;
  if (Array.isArray(a?.files) && a.files.length) return a.files;
  if (a?.attachment_id) return [{ id: a.attachment_id, name: 'Announcement attachment' }];
  return [];
};

export function Announcements() {
  const { session, notify } = useApp();
  const [live, setLive] = useState(null);
  const [confirmedRows, setConfirmedRows] = usePersist(confirmedAnnouncementStoreKey(session), []);
  const confirmedRowsRef = useRef(confirmedRows);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState(null);
  const [revision, setRevision] = useState(0);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [q, setQ] = useState('');
  const [audFilter, setAudFilter] = useState('all');
  const [openingId, setOpeningId] = useState(null);
  const [previewUrls, setPreviewUrls] = useState({});
  const [nonImageIds, setNonImageIds] = useState({});
  useEffect(() => {
    confirmedRowsRef.current = confirmedRows;
  }, [confirmedRows]);
  const role = session.role;
  const canManage = role === 'admin' || role === 'coordinator' || role === 'supervisor';
  const confirmAnnouncementVisible = async (id, createdRow = null) => {
    let feed;
    try {
      ({ feed } = await fetchAnnouncementsWorkspace());
      setLive(mergeConfirmedAnnouncementRows(feed, confirmedRowsRef.current));
      const missing = announcementsMissingFromFeed(feed, confirmedRowsRef.current);
      confirmedRowsRef.current = missing;
      setConfirmedRows(missing);
      setError('');
      setAudFilter('all');
      setQ('');
    } catch (cause) {
      const message = `The server accepted the save, but the announcements feed could not be refreshed: ${cause.message || 'Please try again.'}`;
      setError(message);
      notify(message, 'bad');
      return;
    }

    if (announcementFeedContainsId(feed, id)) {
      notify('Announcement saved.');
      return;
    }

    if (createdRow) {
      notify('Announcement saved. The official feed has not caught up yet.');
      return;
    }

    const message = 'The server accepted the save, but the latest announcements feed does not include this item. Try refreshing; if it remains missing, contact support.';
    setError(message);
    notify(message, 'bad');
  };
  const saveAnnouncement = async (value, { keepOpen = false } = {}) => {
    try {
      const input = { id: value.id, title: value.title, body: value.body, audience: value.aud };
      const result = value.id ? await updateAnnouncement(input) : await createAnnouncement(input);
      const createdRow = value.id ? null : confirmedAnnouncementRow(result, input, session.name);
      if (createdRow) {
        const nextConfirmedRows = mergeConfirmedAnnouncementRows(confirmedRowsRef.current, [createdRow]);
        confirmedRowsRef.current = nextConfirmedRows;
        setConfirmedRows(nextConfirmedRows);
        setLive((current) => current ? mergeConfirmedAnnouncementRows(current, [createdRow]) : current);
        setAudFilter('all');
        setQ('');
      }
      setError('');
      if (!keepOpen) {
        setSheet(null);
        await confirmAnnouncementVisible(result?.id ?? value.id, createdRow);
      }
      return result;
    } catch (cause) {
      setError(cause.message || 'Could not save announcement.');
      throw cause;
    }
  };
  const resolveAttachmentUrl = async (attachmentId, announcementId, storageKey = '') => {
    try {
      return (await downloadFeatureFile('announcement_attachment', attachmentId)).url;
    } catch {
      try {
        return (await downloadFeatureFile('announcement', announcementId)).url;
      } catch {
        if (storageKey && supabase) {
          const { data, error: storageError } = await supabase.storage.from('ojtrack-feature-files').createSignedUrl(storageKey, 3600);
          if (!storageError && data?.signedUrl) return data.signedUrl;
        }
        return (await downloadFeatureFile('announcement', attachmentId)).url;
      }
    }
  };
  const openAttachment = async (attachmentId, announcementId, directUrl, storageKey = '') => {
    if (directUrl) { await Linking.openURL(directUrl); return; }
    setOpeningId(attachmentId || announcementId);
    try {
      const url = await resolveAttachmentUrl(attachmentId, announcementId, storageKey);
      await Linking.openURL(url);
    } catch (cause) {
      notify(cause.message || 'Could not open attachment.', 'bad');
    } finally {
      setOpeningId(null);
    }
  };
  useEffect(() => {
    if (!Array.isArray(live)) return undefined;
    let active = true;
    const pendingAtts = [];
    for (const a of live) {
      const list = getAnnouncementAttachments(a);
      for (const att of list) {
        const fileName = att.original_filename || att.original_name || att.file_name || att.name || '';
        const knownDoc = /\.(pdf|docx?)$/i.test(fileName) || (att.mime_type && !att.mime_type.startsWith('image/'));
        if (!knownDoc && att.id && !att.url && !att.signed_url) pendingAtts.push({ attId: att.id, annId: a.id, storageKey: att.storage_key || '' });
      }
    }
    if (!pendingAtts.length) return undefined;
    Promise.all(
      pendingAtts.map(({ attId, annId, storageKey }) =>
        resolveAttachmentUrl(attId, annId, storageKey)
          .then((url) => [attId, url])
          .catch(() => null),
      ),
    ).then((pairs) => {
      if (!active) return;
      const next = {};
      for (const pair of pairs) if (pair) next[pair[0]] = pair[1];
      if (Object.keys(next).length) setPreviewUrls((prev) => ({ ...prev, ...next }));
    });
    return () => { active = false; };
  }, [live]);
  useEffect(() => { let active = true; fetchAnnouncementsWorkspace().then((data) => { if (active) { setLive(mergeConfirmedAnnouncementRows(data.feed, confirmedRowsRef.current)); const missing = announcementsMissingFromFeed(data.feed, confirmedRowsRef.current); confirmedRowsRef.current = missing; setConfirmedRows(missing); setError(''); } }).catch((cause) => { if (active) setError(cause.message || 'Could not load announcements.'); }); return () => { active = false; }; }, [revision, setConfirmedRows]);
  if (live === null && !error) return <Screen title="Announcements" back><Notice tone="warn" icon="clock">Loading official announcements…</Notice></Screen>;
  if (live === null) return <Screen title="Announcements" back><Notice tone="bad" icon="alert-circle">{error}</Notice></Screen>;
  const rows = live
    .map((a) => ({ ...a, by: a.author_name, date: a.created_at, aud: announcementAudienceLabel(a.target), status: a.is_active ? 'published' : 'archived' }))
    .filter((a) => {
      const needle = q.trim().toLowerCase();
      if (needle && !`${a.title || ''} ${a.body || ''} ${a.by || ''}`.toLowerCase().includes(needle)) return false;
      if (!announcementMatchesAudienceFilter(a, audFilter)) return false;
      return true;
    });
  return (
    <Screen title="Announcements" back fab={canManage ? <Fab label="New announcement" text="Add" aboveTabs={false} onPress={() => setSheet({})} /> : null}>
      <Text style={s.h1}>Announcements</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}><SearchBar value={q} onChange={setQ} placeholder="Search announcements" /></View>
        {role === 'admin' ? <Btn small variant="ghost" icon="archive" label="Archive" onPress={() => setArchiveOpen(true)} style={{ marginBottom: 12, height: 46 }} /> : null}
      </View>
      <Chips wrap={false} value={audFilter} onChange={setAudFilter} options={[{ k: 'all', l: 'All' }, { k: 'everyone', l: 'Everyone' }, { k: 'students', l: 'Students' }, { k: 'coordinators', l: 'Coordinators' }, { k: 'supervisors', l: 'Supervisors' }]} />
      <View style={{ height: 14 }} />
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {rows.length ? rows.map((a) => (
        <View key={a.id} style={s.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <Avatar name={a.by || 'OJT Office'} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={s.h2} numberOfLines={1}>{a.by || 'OJT Office'}</Text>
                <Text style={s.muted} numberOfLines={1}>{a.date ? fmt(String(a.date).slice(0, 10)) : ''} · {a.aud || 'Everyone'}</Text>
              </View>
            </View>
            {canManage && (role === 'admin' || Number(a.created_by || a.author_id || a.user_id || 0) === Number(session.id) || Boolean(a.is_authored)) ? (
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <IconBtn icon="edit-2" label={`Edit ${a.title}`} onPress={() => setSheet({ ...a, aud: a.aud || 'Everyone' })} />
                <IconBtn icon="archive" label={`Archive ${a.title}`} onPress={async () => { try { await archiveAnnouncement(a.id); setRevision((v) => v + 1); notify('Announcement archived.'); } catch (cause) { setError(cause.message || 'Could not archive announcement.'); } }} />
              </View>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
            <View style={[s.pill, { backgroundColor: '#EEF0F3' }]}><Text style={[s.pillTx, { color: C.muted }]}>General</Text></View>
            <View style={[s.pill, { backgroundColor: C.surface2 }]}><Text style={[s.pillTx, { color: C.navy }]}>{a.aud || 'Everyone'}</Text></View>
          </View>
          <Tap label={a.title} disabled={!canManage || !(role === 'admin' || Number(a.created_by || a.author_id || a.user_id || 0) === Number(session.id) || Boolean(a.is_authored))} onPress={() => setSheet({ ...a, aud: a.aud || 'Everyone' })}>
            <Text style={[s.h2, { marginTop: 12 }]}>{a.title}</Text>
            <Text style={{ color: C.text, fontSize: 13.5, lineHeight: 20, marginTop: 6 }}>{a.body}</Text>
          </Tap>
          {getAnnouncementAttachments(a).map((att, idx) => {
            const fileName = att.original_filename || att.original_name || att.file_name || att.name || `Attachment ${idx + 1}`;
            const targetId = att.id || a.id;
            const directUrl = att.url || att.signed_url || previewUrls[targetId] || null;
            const knownDoc = /\.(pdf|docx?)$/i.test(fileName) || (att.mime_type && !att.mime_type.startsWith('image/'));
            const showImage = Boolean(directUrl) && !knownDoc && !nonImageIds[targetId];
            return showImage ? (
              <Tap key={att.id || idx} label={`Open ${fileName}`} onPress={() => openAttachment(att.id, a.id, directUrl, att.storage_key)} style={{ marginTop: 10 }}>
                <Image source={{ uri: directUrl }} resizeMode="cover" onError={() => setNonImageIds((prev) => ({ ...prev, [targetId]: true }))} style={{ width: '100%', height: 220, borderRadius: 12, backgroundColor: C.surface2 }} />
              </Tap>
            ) : (
              <Tap key={att.id || idx} label={`Open ${fileName}`} disabled={openingId === targetId} onPress={() => openAttachment(att.id, a.id, directUrl, att.storage_key)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.line }}>
                <Icon name="paperclip" size={15} color={C.navy} />
                <Text style={{ flex: 1, color: C.navy, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>{fileName}</Text>
                <Text style={s.muted}>{openingId === targetId ? 'Opening…' : 'Open'}</Text>
              </Tap>
            );
          })}
          <View style={{ borderTopWidth: 1, borderTopColor: C.line, marginTop: 14, paddingTop: 10 }}>
            <Text style={[s.muted, { textAlign: 'center' }]}>Official campus announcement</Text>
          </View>
        </View>
      )) : <Empty icon="bell" title="No announcements" text={q || audFilter !== 'all' ? 'Try another search or audience filter.' : 'Nothing has been posted for you yet.'} />}
      {canManage ? <Notice icon="shield">Publishing, editing, archiving, and attachments are server-confirmed.</Notice> : null}
      {sheet ? <AnnSheet item={sheet.id ? sheet : null} role={role} previewUrls={previewUrls} nonImageIds={nonImageIds} onOpenAttachment={openAttachment} onClose={() => setSheet(null)} onSave={saveAnnouncement} onAttached={async (id) => { setSheet(null); const row = confirmedRowsRef.current.find((item) => String(item.id) === String(id)); await confirmAnnouncementVisible(id, row || null); }} onArchive={async (id) => { try { await archiveAnnouncement(id); setSheet(null); setRevision((v) => v + 1); notify('Announcement archived.'); } catch (cause) { setError(cause.message || 'Could not archive announcement.'); } }} /> : null}
      {archiveOpen ? <AnnouncementArchive onClose={() => setArchiveOpen(false)} onRestore={async (id) => { await restoreAnnouncement(id); setArchiveOpen(false); setRevision((v) => v + 1); notify('Announcement restored.'); }} /> : null}
    </Screen>
  );
}

function AnnouncementArchive({ onClose, onRestore }) {
  const [rows, setRows] = useState(null); const [error, setError] = useState(''); const [confirm, setConfirm] = useState(null); const [busy, setBusy] = useState(false);
  useEffect(() => { let active = true; fetchArchivedAnnouncements().then((data) => { if (active) setRows(data.rows || []); }).catch((cause) => { if (active) setError(cause.message || 'Could not load the archive.'); }); return () => { active = false; }; }, []);
  return <Sheet title="Archived announcements" onClose={() => !busy && onClose()}>{!rows && !error ? <Notice tone="warn" icon="clock">Loading official archive…</Notice> : null}{error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}{rows?.length ? rows.map((row) => <View key={row.id} style={s.card}><Text style={s.h2}>{row.title}</Text><Text style={[s.muted, { marginVertical: 6 }]}>{row.author_name || 'OJT Office'} · {fmt(row.created_at)}</Text><Btn small label={confirm === row.id ? 'Confirm restore' : 'Restore'} disabled={busy} onPress={async () => { if (confirm !== row.id) { setConfirm(row.id); return; } setBusy(true); try { await onRestore(row.id); } catch (cause) { setError(cause.message || 'Could not restore announcement.'); } finally { setBusy(false); } }} /></View>) : rows ? <Empty icon="bell" title="No archived announcements" /> : null}</Sheet>;
}

export function AnnSheet({ item, role, previewUrls = {}, nonImageIds = {}, onOpenAttachment, onClose, onSave, onAttached, onArchive }) {
  const auds = role === 'admin' ? ['Everyone', 'Students', 'Coordinators', 'Supervisors'] : role === 'supervisor' ? ['Students', 'Everyone'] : ['My students', 'Everyone'];
  const f = useForm({ title: item?.title || '', body: item?.body || '', aud: item?.aud || auds[0] });
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [files, setFiles] = useState([]);
  const [pendingUpload, setPendingUpload] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const go = async (status) => {
    const e = {};
    if (!f.v.title.trim()) e.title = 'Title is required.';
    if (!f.v.body.trim()) e.body = 'Message is required.';
    if (Object.keys(e).length) { f.setE(e); return; }
    setBusy(true); setUploadError('');
    try { await onSave({ ...(item || {}), ...f.v, status }); }
    catch (cause) { setUploadError(cause.message || 'Could not save announcement.'); }
    finally { setBusy(false); }
  };
  const chooseFiles = async () => {
    setUploadError('');
    const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png'], multiple: true, copyToCacheDirectory: true });
    if (result.canceled) return;
    const valid = [];
    for (const asset of result.assets || []) {
      if (!asset.name || !/\.(pdf|jpe?g|png|docx?)$/i.test(asset.name) || !asset.size || asset.size > 10 * 1024 * 1024) {
        setUploadError('Only PDF, JPG, PNG, DOC, or DOCX files up to 10 MB are allowed.');
        continue;
      }
      valid.push({ name: asset.name, uri: asset.uri, file: asset.file || null, requestId: randomUUID() });
    }
    if (valid.length) setFiles(valid);
  };
  const saveWithFiles = async () => {
    const e = {};
    if (!f.v.title.trim()) e.title = 'Title is required.';
    if (!f.v.body.trim()) e.body = 'Message is required.';
    if (Object.keys(e).length) { f.setE(e); return; }
    setBusy(true); setUploadError('');
    try {
      const value = { ...(item || {}), ...f.v, status: 'published' };
      const result = pendingUpload || await onSave(value, { keepOpen: true });
      setPendingUpload(result);
      const announcementId = result?.id || item?.id;
      for (const file of files) {
        const bytes = Platform.OS === 'web' && file.file
          ? await file.file.arrayBuffer()
          : await (await fetch(file.uri)).arrayBuffer();
        await attachAnnouncementFile({ announcementId, requestId: file.requestId, name: file.name, bytes });
      }
      await onAttached?.(announcementId, result);
      setPendingUpload(null);
    } catch (cause) {
      setUploadError(cause.message || 'Could not upload announcement attachments.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet title={item ? 'Manage announcement' : 'New announcement'} onClose={() => !busy && onClose()}
      footer={<><Btn label={busy ? 'Saving…' : item ? 'Save changes' : 'Publish'} disabled={busy} onPress={files.length ? saveWithFiles : () => go('published')} />{item ? <Btn variant={confirmArchive ? 'danger' : 'ghost'} disabled={busy} label={confirmArchive ? 'Confirm archive' : 'Archive announcement'} onPress={() => confirmArchive ? onArchive(item.id) : setConfirmArchive(true)} /> : null}</>}>
      {uploadError ? <Notice tone="bad" icon="alert-circle">{uploadError}</Notice> : null}
      <Field label="Title" value={f.v.title} onChangeText={f.set('title')} error={f.e.title} />
      <Field label="Message" multiline value={f.v.body} onChangeText={f.set('body')} error={f.e.body} />
      <Text style={s.label}>Audience</Text>
      <Chips value={f.v.aud} onChange={f.set('aud')} options={opts(auds)} />
      {getAnnouncementAttachments(item).length ? (
        <View style={{ marginTop: 12 }}>
          <Text style={s.label}>Current attachments</Text>
          {getAnnouncementAttachments(item).map((att, idx) => {
            const fileName = att.original_filename || att.original_name || att.file_name || att.name || `Attachment ${idx + 1}`;
            const targetId = att.id || item.id;
            const directUrl = att.url || att.signed_url || previewUrls[targetId] || null;
            const knownDoc = /\.(pdf|docx?)$/i.test(fileName) || (att.mime_type && !att.mime_type.startsWith('image/'));
            const showImage = Boolean(directUrl) && !knownDoc && !nonImageIds[targetId];
            return showImage ? (
              <Tap key={att.id || idx} label={`Open ${fileName}`} onPress={() => onOpenAttachment?.(att.id, item.id, directUrl, att.storage_key)} style={{ marginTop: 6 }}>
                <Image source={{ uri: directUrl }} resizeMode="cover" style={{ width: '100%', height: 160, borderRadius: 12, backgroundColor: C.surface2 }} />
                <Text style={[s.muted, { marginTop: 4 }]} numberOfLines={1}>{fileName}</Text>
              </Tap>
            ) : (
              <Tap key={att.id || idx} label={`Open ${fileName}`} onPress={() => onOpenAttachment?.(att.id, item.id, directUrl, att.storage_key)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.line }}>
                <Icon name="paperclip" size={15} color={C.navy} />
                <Text style={{ flex: 1, color: C.navy, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>{fileName}</Text>
                <Text style={s.muted}>Open</Text>
              </Tap>
            );
          })}
        </View>
      ) : null}
      <Btn small variant="ghost" label="Choose attachments" disabled={busy} onPress={chooseFiles} style={{ marginTop: 10 }} />
      {files.map((file) => <Text key={file.requestId} style={[s.muted, { marginTop: 4 }]}>{file.name}</Text>)}
      {confirmArchive ? <Notice tone="bad" icon="alert-circle">Archive this announcement? It will be removed from the active feed but retained in the official archive.</Notice> : null}
      <View style={{ height: 10 }} />
    </Sheet>
  );
}
