import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Pill, Card, Row, Empty, Notice, Sheet } from '../../components/index';
import { s } from '../../theme/index';
import { fetchNotificationsWorkspace, markAllNotificationsRead, markNotificationRead } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';

export function NotificationsSheet({ onClose }) {
  const { nav, session, store, setStore } = useApp();
  const [live, setLive] = useState(store.notifications || null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetchNotificationsWorkspace()
      .then((data) => {
        if (!active) return;
        setLive(data.items);
        setStore((prev) => ({ ...prev, notifications: data.items }));
      })
      .catch((cause) => {
        if (active) setError(cause.message || 'Could not load notifications.');
      });
    return () => { active = false; };
  }, [setStore]);

  const list = (live || []).map((item) => ({
    ...item,
    id: item.id,
    t: item.notif_type === 'info' ? 'Update' : item.notif_type,
    d: item.message,
    w: new Date(item.created_at).toLocaleDateString(),
    u: !item.is_read,
  }));

  const destination = (link) => {
    if (!link) return null;
    if (link.includes('requirements')) return session.role === 'coordinator' ? 'reviews' : 'tasks';
    if (link.includes('announcements')) return 'announcements';
    if (link.includes('certificate')) return 'certificates';
    if (link.includes('evaluation')) return 'evaluations';
    if (link.includes('messages')) return 'messages';
    if (link.includes('dashboard')) return 'home';
    return null;
  };

  const updateItems = (updater) => {
    setLive((items) => {
      const next = updater(items || []);
      setStore((prev) => ({ ...prev, notifications: next }));
      return next;
    });
  };

  const open = async (item) => {
    try {
      if (item.u && item.id) {
        await markNotificationRead(item.id);
        updateItems((items) => items.map((entry) => entry.id === item.id ? { ...entry, is_read: 1 } : entry));
      }
      const go = destination(item.link);
      onClose();
      if (go) {
        if (['announcements', 'certificates', 'evaluations', 'messages'].includes(go)) nav.push(go);
        else nav.go(go);
      }
    } catch (cause) {
      setError(cause.message || 'Could not open notification.');
    }
  };

  const markAll = async () => {
    setBusy(true);
    try {
      await markAllNotificationsRead();
      updateItems((items) => items.map((entry) => ({ ...entry, is_read: 1 })));
    } catch (cause) {
      setError(cause.message || 'Could not mark notifications as read.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title="Notifications" onClose={onClose} footer={list.some((item) => item.u) ? <Btn small variant="ghost" label={busy ? 'Marking…' : 'Mark all read'} disabled={busy} onPress={markAll} /> : null}>
      {live === null && !error ? <Notice tone="warn" icon="clock">Loading official notifications…</Notice> : null}
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {live !== null && list.length ? (
        <Card>
          {list.map((n, i) => (
            <Row key={n.id || i} icon="bell" title={n.t} sub={n.d} onPress={() => open(n)} last={i === list.length - 1}
              right={<View style={{ alignItems: 'flex-end', gap: 6 }}><Text style={s.muted}>{n.w}</Text>{n.u ? <Pill label="New" tone="ok" /> : null}</View>} />
          ))}
        </Card>
      ) : live !== null && !error ? (
        <Empty icon="bell" title="No notifications" text="You're all caught up." />
      ) : null}
    </Sheet>
  );
}
