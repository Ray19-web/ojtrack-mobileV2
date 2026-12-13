import React from 'react';
import { Image, View, Text } from 'react-native';
import { C, s } from '../theme/index';
import { initials } from '../utils/format';
import { useApp } from '../context/AppContext';

export function Avatar({ name, uri, size = 40, dot, tone = C.navy }) {
  const app = useApp();
  const isSelf = Boolean(name && app?.session?.name && name === app.session.name);
  const resolvedUri = uri || (isSelf ? (app?.store?.avatarUri || app?.store?.liveProfile?.avatar_url || null) : null);

  return (
    <View style={{ width: size, height: size }}>
      {resolvedUri ? (
        <Image source={{ uri: resolvedUri }} style={{ width: size, height: size, borderRadius: size / 2 }} />
      ) : (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.36 }}>{initials(name)}</Text>
        </View>
      )}
      {dot ? <View style={s.dot} /> : null}
    </View>
  );
}
