import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Pill, Card, Row, Empty, Notice, Screen } from '../../components/index';
import { s } from '../../theme/index';
import { fetchNotificationsWorkspace, markAllNotificationsRead, markNotificationRead } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';

export function Notifications() {
  const { nav, session } = useApp();
  const [live, setLive] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { let active = true; fetchNotificationsWorkspace().then((data) => { if (active) setLive(data.items); }).catch((cause) => { if (active) setError(cause.message || 'Could not load notifications.'); }); return () => { active = false; }; }, []);
  if (live === null && !error) return <Screen title="Notifications" back><Text style={s.muted}>Loading official notifications…</Text></Screen>;
  if (live === null) return <Screen title="Notifications" back><Text style={s.err}>⚠ {error}</Text></Screen>;
  const list = live.map((item) => ({ ...item, id: item.id, t: item.notif_type === 'info' ? 'Update' : item.notif_type, d: item.message, w: new Date(item.created_at).toLocaleDateString(), u: !item.is_read }));
  const destination = (link) => { if (!link) return null; if (link.includes('requirements')) return session.role === 'coordinator' ? 'reviews' : 'tasks'; if (link.includes('announcements')) return 'announcements'; if (link.includes('certificate')) return 'certificates'; if (link.includes('evaluation')) return 'evaluations'; if (link.includes('messages')) return 'messages'; if (link.includes('dashboard')) return 'home'; return null; };
  const open = async (item) => { try { if (item.u && item.id) { await markNotificationRead(item.id); setLive((items) => items.map((entry) => entry.id === item.id ? { ...entry, is_read: 1 } : entry)); } const go = destination(item.link); if (go) { if (['announcements', 'certificates', 'evaluations', 'messages'].includes(go)) nav.push(go); else nav.go(go); } } catch (cause) { setError(cause.message || 'Could not open notification.'); } };
  const markAll = async () => { setBusy(true); try { await markAllNotificationsRead(); setLive((items) => items.map((entry) => ({ ...entry, is_read: 1 }))); } catch (cause) { setError(cause.message || 'Could not mark notifications as read.'); } finally { setBusy(false); } };
  return (
    <Screen title="Notifications" back>
      <Text style={s.h1}>Updates</Text>
      {list.some((item) => item.u) ? <Btn small variant="ghost" label={busy ? 'Marking…' : 'Mark all read'} disabled={busy} onPress={markAll} /> : null}
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {list.length ? <Card>{list.map((n, i) => (
        <Row key={n.id || i} icon="bell" title={n.t} sub={n.d} onPress={() => open(n)} last={i === list.length - 1} right={<View style={{ alignItems: 'flex-end', gap: 6 }}><Text style={s.muted}>{n.w}</Text>{n.u ? <Pill label="New" tone="ok" /> : null}</View>} />
      ))}</Card> : <Empty icon="bell" title="No notifications" text="You're all caught up." />}
    </Screen>
  );
}
