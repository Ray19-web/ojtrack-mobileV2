import React from 'react';
import { View, Text } from 'react-native';
import { Icon } from './Icon';
import { C, s } from '../theme/index';

export function Empty({ icon = 'inbox', title, text }) {
  return (
    <View style={[s.card, { alignItems: 'center', paddingVertical: 32 }]}>
      <View style={[s.iconBox, { width: 52, height: 52, borderRadius: 18, marginBottom: 12 }]}><Icon name={icon} size={22} color={C.navy} /></View>
      <Text style={s.h2}>{title}</Text>
      {text ? <Text style={[s.muted, { textAlign: 'center', marginTop: 6 }]}>{text}</Text> : null}
    </View>
  );
}
