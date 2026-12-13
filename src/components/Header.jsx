import React, { useEffect, useState } from 'react';
import { Image, View, Text } from 'react-native';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { s } from '../theme/index';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { NotificationsSheet } from '../screens/shared/NotificationsSheet';

export function Header({ title, back }) {
  const { nav, session, store, setStore } = useApp();
  const [notifOpen, setNotifOpen] = useState(false);
  const hasUnread = Array.isArray(store.notifications) && store.notifications.some((item) => !item.is_read);
  const avatarUri = store.avatarUri || store.liveProfile?.avatar_url || null;

  useEffect(() => {
    if (avatarUri || !session?.id) return;
    let active = true;
    supabase.rpc('mobile_get_avatar')
      .then(({ data }) => {
        if (active && data) {
          setStore((p) => ({ ...p, avatarUri: data }));
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [avatarUri, session?.id, setStore]);
  return (
    <>
      <View style={s.header}>
        <Tap style={s.sq} label={back ? 'Go back' : 'Notifications'} onPress={back ? nav.pop : () => setNotifOpen(true)}>
          <Icon name={back ? 'chevron-left' : 'bell'} size={18} />
          {!back && hasUnread ? <View style={s.dot} /> : null}
        </Tap>
        <View style={{ flex: 1, alignItems: 'center' }}><Text style={s.hTitle} numberOfLines={1}>{title}</Text></View>
        <Tap label="Open profile" onPress={() => nav.push('profile')}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={{ width: 38, height: 38, borderRadius: 19 }} />
          ) : (
            <Avatar name={session.name} dot />
          )}
        </Tap>
      </View>
      {notifOpen ? <NotificationsSheet onClose={() => setNotifOpen(false)} /> : null}
    </>
  );
}
