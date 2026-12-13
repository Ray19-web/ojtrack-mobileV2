import React from 'react';
import { View, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { C, TONES } from '../theme/index';

export function Toast({ toast }) {
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  const t = TONES[toast.tone];
  return (
    <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', top: insets.top + 8, left: 20, right: 20, backgroundColor: C.surface2, borderRadius: 18, borderWidth: 1, borderColor: t.fg, padding: 14, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <Icon name={t.ic} size={16} color={t.fg} />
      <Text style={{ color: C.text, flex: 1, fontSize: 13.5 }}>{toast.msg}</Text>
    </View>
  );
}
