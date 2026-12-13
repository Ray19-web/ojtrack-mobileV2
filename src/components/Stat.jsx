import React from 'react';
import { View, Text } from 'react-native';
import { s } from '../theme/index';

export function Stat({ label, value, unit, tone }) {
  return (
    <View style={[s.card, { flex: 1, padding: 14 }]}>
      <Text style={s.muted}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, marginTop: 6 }}>
        <Text style={[s.stat, tone && { color: tone }]}>{value}</Text>
        {unit ? <Text style={[s.muted, { marginBottom: 3 }]}>{unit}</Text> : null}
      </View>
    </View>
  );
}
