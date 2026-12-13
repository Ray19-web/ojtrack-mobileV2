import React from 'react';
import { View, Text } from 'react-native';
import { Tap } from './Tap';
import { C, s } from '../theme/index';

export function SectionTitle({ title, action, onAction }) {
  return (
    <View style={s.secRow}>
      <Text style={s.h2}>{title}</Text>
      {action ? <Tap onPress={onAction} label={action}><Text style={{ color: C.navy, fontSize: 13, fontWeight: '600' }}>{action}</Text></Tap> : null}
    </View>
  );
}
