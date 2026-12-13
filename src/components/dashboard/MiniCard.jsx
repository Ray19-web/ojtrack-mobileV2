import React from 'react';
import { View, Text } from 'react-native';
import { Icon } from '../Icon';
import { Tap } from '../Tap';
import { C, s } from '../../theme/index';

export function MiniCard({ icon, title, sub, onPress }) {
  return (
    <Tap onPress={onPress} label={`${title}. ${sub}`} hitSlop={0} style={{ flex: 1, backgroundColor: C.surface, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.line, minHeight: 148 }}>
      <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={20} color={C.navy} /></View>
      <Text style={{ color: C.text, fontSize: 16, fontWeight: '800', marginTop: 14 }}>{title}</Text>
      <Text style={[s.muted, { marginTop: 4 }]}>{sub}</Text>
    </Tap>
  );
}
