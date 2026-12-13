import React from 'react';
import { View, Text } from 'react-native';
import { Icon } from './Icon';
import { SkeletonList } from './Skeleton';
import { C, TONES } from '../theme/index';

export function Notice({ tone = 'info', icon = 'info', children }) {
  if (tone === 'warn' && icon === 'clock') {
    return <SkeletonList count={3} />;
  }
  const t = TONES[tone];
  return (
    <View style={{ flexDirection: 'row', gap: 10, backgroundColor: t.bg, borderRadius: 16, padding: 12, marginBottom: 14, alignItems: 'flex-start' }}>
      <Icon name={icon} size={16} color={t.fg} />
      <Text style={{ flex: 1, color: C.text, fontSize: 12.5, lineHeight: 18 }}>{children}</Text>
    </View>
  );
}
