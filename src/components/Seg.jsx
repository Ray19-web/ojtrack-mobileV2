import React from 'react';
import { View, Text } from 'react-native';
import { Tap } from './Tap';
import { C, s } from '../theme/index';

export function Seg({ options, value, onChange }) {
  return (
    <View style={s.seg} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.k === value;
        return (
          <Tap key={o.k} onPress={() => onChange(o.k)} label={o.l} role="tab" state={{ selected: on }} hitSlop={0} style={[s.segItem, on && { backgroundColor: C.navy }]}>
            <Text numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '700', color: on ? C.onNavy : C.muted }}>{o.l}</Text>
          </Tap>
        );
      })}
    </View>
  );
}
