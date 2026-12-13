import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { C, s } from '../theme/index';

export function Chips({ options, value, onChange, multi, wrap = true, stack = false }) {
  const isOn = (k) => (multi ? value.includes(k) : value === k);
  const press = (k) => (multi ? onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k]) : onChange(k));
  const Wrap = stack || wrap ? View : ScrollView;
  const wp = stack
    ? { style: { flexDirection: 'column', alignItems: 'flex-start', gap: 8 } }
    : wrap
      ? { style: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } }
      : { horizontal: true, showsHorizontalScrollIndicator: false, contentContainerStyle: { gap: 8 } };
  return (
    <Wrap {...wp}>
      {options.map((o) => (
        <Tap key={o.k} onPress={() => press(o.k)} label={o.l} state={{ selected: isOn(o.k) }} hitSlop={0}
          style={[s.chip, stack && { height: 'auto', minHeight: 36, paddingVertical: 7, maxWidth: '100%' }, isOn(o.k) && { backgroundColor: '#FFF4DC', borderColor: C.gold }]}>
          {isOn(o.k) ? <Icon name="check" size={12} color={C.gold} /> : null}
          <Text style={{ color: isOn(o.k) ? C.navy : C.muted, fontSize: 12.5, fontWeight: '600', flexShrink: 1 }}>{o.l}</Text>
        </Tap>
      ))}
    </Wrap>
  );
}
