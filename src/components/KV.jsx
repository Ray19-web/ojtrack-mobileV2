import React from 'react';
import { View, Text } from 'react-native';
import { s } from '../theme/index';

export function KV({ k, v, last, right }) {
  return (
    <View style={[s.kv, !last && s.kvLine]}>
      <Text style={s.muted}>{k}</Text>
      {right || <Text style={s.kvV} numberOfLines={2}>{v}</Text>}
    </View>
  );
}
