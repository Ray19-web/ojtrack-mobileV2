import React, { useEffect, useState } from 'react';
import { View, Text, TextInput } from 'react-native';
import { Btn, Card, Row, Seg, Check, Field, Empty, Notice, Sheet, Screen, Fab, Icon } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { fetchThreadsWorkspace } from '../../lib/supabase';
import { archiveMessageThread, fetchMessageContacts, openMessageThread } from '../../lib/messages';

export function Messages() {
  const { nav } = useApp();
  const [live, setLive] = useState(null);
  const [error, setError] = useState('');
  const [newChat, setNewChat] = useState(false);
  const [revision, setRevision] = useState(0);
  const [folder, setFolder] = useState('active');
  const [manage, setManage] = useState(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { let active = true; fetchThreadsWorkspace(folder).then((data) => { if (active) setLive((data.items || []).map((item) => ({ id: item.id, name: item.title, type: item.thread_type, last: item.latest_message || 'No messages yet', time: item.updated_at || '', unread: Number(item.unread_count || 0) }))); }).catch((cause) => { if (active) setError(cause.message || 'Could not load messages.'); }); return () => { active = false; }; }, [revision, folder]);
  if (live === null && !error) return <Screen title="Messages" back><Text style={s.muted}>Loading official messages…</Text></Screen>;
  if (live === null) return <Screen title="Messages" back><Text style={s.err}>⚠ {error}</Text></Screen>;
  const rows = live;
  return (
    <View style={s.fill}>
    <Screen title="Messages" back>
      <Text style={s.h1}>Messages</Text>
      <Seg value={folder} onChange={setFolder} options={[{ k: 'active', l: 'Active' }, { k: 'archived', l: 'Archived' }]} />
      {rows.length ? <Card>{rows.map((c, i) => (
        <Row key={c.id} avatar={c.name} title={c.name} sub={`${c.type === 'group' ? 'Group · ' : ''}${c.last}`} last={i === rows.length - 1} onPress={() => nav.push('chat', { convo: c })}
          right={<View style={{ alignItems: 'flex-end', gap: 6 }}><Text style={s.muted}>{c.time}</Text><Btn small variant="ghost" label="Manage" onPress={() => { setManage(c); setConfirm(false); }} />{c.unread ? <View style={{ backgroundColor: C.gold, borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.text, fontSize: 11, fontWeight: '800' }}>{c.unread}</Text></View> : null}</View>} />
      ))}</Card> : <Empty icon="message-circle" title={folder === 'archived' ? 'No archived conversations' : 'No conversations'} text="Start a message with an authorized contact." />}
      {manage ? <Sheet title="Manage conversation" onClose={() => setManage(null)} footer={<Btn variant={folder === 'active' ? 'danger' : 'primary'} label={confirm ? `Confirm ${folder === 'active' ? 'archive' : 'restore'}` : folder === 'active' ? 'Archive conversation' : 'Restore conversation'} onPress={async () => { if (!confirm) { setConfirm(true); return; } await archiveMessageThread(manage.id, folder === 'active'); setManage(null); setConfirm(false); setRevision((v) => v + 1); }} />}><Notice tone="warn" icon="archive">{confirm ? 'Confirm this server-side conversation action.' : 'This changes only your conversation folder; other members keep their access.'}</Notice></Sheet> : null}
      {newChat ? <NewChat onClose={() => setNewChat(false)} onCreate={async (payload) => { const result = await openMessageThread(payload); setNewChat(false); setRevision((v) => v + 1); nav.push('chat', { convo: { id: result.thread_id, name: payload.name || 'Direct conversation', type: payload.type, last: '', time: '' } }); }} /> : null}
    </Screen>
    <Fab icon="plus" label="Add" onPress={() => setNewChat(true)} />
    </View>
  );
}

export function NewChat({ onClose, onCreate }) {
  const [mode, setMode] = useState('direct');
  const [pick, setPick] = useState([]);
  const [name, setName] = useState('');
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const [contacts, setContacts] = useState(null);
  useEffect(() => { fetchMessageContacts().then((data) => setContacts(data)).catch((cause) => setErr(cause.message || 'Could not load authorized contacts.')); }, []);
  const go = async () => {
    if (!pick.length) { setErr('Choose at least one contact.'); return; }
    if (mode === 'group' && !name.trim()) { setErr('Give the group a name.'); return; }
    try {
      await onCreate({ type: mode, name: mode === 'group' ? name.trim() : '', participantIds: pick });
    } catch (cause) {
      setErr(cause.message || 'Could not create this conversation.');
    }
  };
  return (
    <Sheet title="New message" onClose={onClose} footer={<Btn label={mode === 'group' ? 'Create group' : 'Start chat'} onPress={go} />}>
      <Seg value={mode} onChange={(m) => { setMode(m); setPick([]); setErr(''); }} options={contacts?.can_create_group ? [{ k: 'direct', l: 'Direct' }, { k: 'group', l: 'Group' }] : [{ k: 'direct', l: 'Direct' }]} />
      {mode === 'group' ? <Field label="Group name" value={name} onChangeText={(t) => { setName(t); setErr(''); }} /> : null}
      <Text style={s.label}>Authorized contacts</Text>
      <View style={[s.input, { marginBottom: 8, gap: 8 }]}>
        <Icon name="search" size={16} color={C.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search contacts..."
          placeholderTextColor={C.muted}
          style={{ flex: 1, color: C.text, paddingVertical: 0 }}
        />
      </View>
      {(contacts?.contacts || []).filter((c) => !q.trim() || `${c.name || ''} ${c.subtitle || ''} ${c.role || ''}`.toLowerCase().includes(q.trim().toLowerCase())).map((c) => (
        <View key={c.user_id} style={{ paddingVertical: 8 }}>
          <Check label={`${c.name} · ${c.subtitle || c.role}`} on={pick.includes(c.user_id)} onChange={() => { setErr(''); setPick((p) => (mode === 'direct' ? [c.user_id] : p.includes(c.user_id) ? p.filter((x) => x !== c.user_id) : [...p, c.user_id])); }} />
        </View>
      ))}
      {err ? <Text style={s.err}>⚠ {err}</Text> : null}
    </Sheet>
  );
}
