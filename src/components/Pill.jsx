import React from 'react';
import { View, Text } from 'react-native';
import { Icon } from './Icon';
import { TONES, s } from '../theme/index';
import { STATUS } from '../constants/status';

export function Pill({ status, label, tone }) {
  const st = STATUS[status] || [status, 'mute'];
  const t = TONES[tone || st[1]];
  const text = label || st[0];
  return (
    <View style={[s.pill, { backgroundColor: t.bg }]} accessible accessibilityLabel={`Status: ${text}`}>
      <Icon name={t.ic} size={11} color={t.fg} />
      <Text style={[s.pillTx, { color: t.fg }]}>{text}</Text>
    </View>
  );
}
