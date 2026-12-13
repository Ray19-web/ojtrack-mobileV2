import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TextInput, Platform, KeyboardAvoidingView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Icon, Tap, Header, Notice } from '../../components/index';
import { useApp } from '../../context/AppContext';
import { C, s } from '../../theme/index';
import { fetchMessagePage, fetchMessageReceipts, markMessagesRead, sendMessage } from '../../lib/messages';

export function Chat({ params }) {
  const { convo } = params;
  const { session } = useApp() || {};
  const insets = useSafeAreaInsets();
  const [msgs, setMsgs] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [receipts, setReceipts] = useState({});
  const [text, setText] = useState('');
  const ref = useRef(null);
  const load = useCallback(() => fetchMessagePage(convo.id).then(async (data) => {
    const rows = data.messages || [];
    setMsgs(rows);
    try {
      const unreadIds = rows.filter((row) => !row.mine).map((row) => row.id);
      if (unreadIds.length) await markMessagesRead(convo.id, unreadIds);
      const mineIds = rows.filter((row) => row.mine).map((row) => row.id);
      if (mineIds.length) {
        const result = await fetchMessageReceipts(convo.id, mineIds);
        setReceipts(Object.fromEntries((result || []).map((row) => [row.id, row])));
      }
    } catch {}
  }).catch((cause) => { setMsgs([]); setError(cause.message || 'Could not load this conversation.'); }), [convo.id]);
  useEffect(() => { load(); }, [load]);
  const send = async () => { if (!text.trim() || busy) return; setBusy(true); setError(''); try { await sendMessage(convo.id, text); setText(''); await load(); } catch (cause) { setError(cause.message || 'Could not send message.'); } finally { setBusy(false); } };
  return (
    <View style={[s.fill, { paddingTop: insets.top }]}>
      <Header title={convo.name} back />
      <Text style={[s.muted, { textAlign: 'center' }]}>{convo.type === 'group' ? `Group · ${convo.members} members · visible to members only` : 'Direct message'}</Text>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
        <ScrollView ref={ref} onContentSizeChange={() => ref.current && ref.current.scrollToEnd({ animated: true })} contentContainerStyle={{ padding: 20, gap: 10 }}>
          {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}{msgs === null ? <Notice tone="warn" icon="clock">Loading official messages…</Notice> : null}
          {(msgs || []).map((m) => {
            const mine = m.mine;
            const senderName = mine
              ? (m.sender_name || m.author_name || m.from_name || session?.name || 'You')
              : (m.sender_name || m.author_name || m.from_name || convo.name || 'Member');
            const senderUri = m.sender_avatar_url || m.author_avatar_url || m.from_avatar_url || m.avatar_url;
            const isGroup = convo.type === 'group';
            return (
              <View key={m.id} style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: mine ? 'flex-end' : 'flex-start', gap: 8 }}>
                {!mine ? <Avatar name={senderName} uri={senderUri} size={32} tone={C.navy} /> : null}
                <View style={{ maxWidth: '78%', alignItems: mine ? 'flex-end' : 'flex-start' }}>
                  {isGroup || !mine ? <Text style={{ color: mine ? C.navy : C.muted, fontSize: 11, fontWeight: '700', marginHorizontal: 4, marginBottom: 4 }}>{mine ? (session?.name || 'You') : senderName}</Text> : null}
                  <View style={{ backgroundColor: mine ? C.navy : C.surface2, borderRadius: 18, borderBottomRightRadius: mine ? 5 : 18, borderBottomLeftRadius: mine ? 18 : 5, paddingHorizontal: 13, paddingVertical: 10, borderWidth: mine ? 0 : 1, borderColor: C.line }}>
                    <Text style={{ color: mine ? C.onNavy : C.text, fontSize: 14, lineHeight: 20 }}>{m.message}</Text>
                    <Text style={{ color: mine ? 'rgba(255,255,255,0.72)' : C.muted, fontSize: 10.5, marginTop: 4 }}>{m.sent_at || ''}{mine && receipts[m.id] ? ` · Read ${receipts[m.id].read_by?.length || 0}/${receipts[m.id].recipient_count || 0}` : ''}</Text>
                  </View>
                </View>
                {mine ? <Avatar name={senderName} uri={senderUri} size={32} tone={C.navyDeep} /> : null}
              </View>
            );
          })}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 8, paddingBottom: insets.bottom + 10 }}>
          <View style={[s.input, { flex: 1, borderRadius: 24 }]}>
            <TextInput value={text} onChangeText={setText} placeholder="Message" placeholderTextColor={C.muted} accessibilityLabel="Message" style={{ flex: 1, color: C.text, fontSize: 14, paddingVertical: 0 }} />
          </View>
          <Tap label="Send" disabled={busy} onPress={send} style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' }}><Icon name="send" size={18} color={C.onNavy} /></Tap>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

/* Shared "More" list screen */
