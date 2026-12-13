import React from 'react';
import { View } from 'react-native';
import { C } from '../theme/index';

export function SegBar({ pct, ticks = 36, height = 34 }) {
  const on = Math.round((pct / 100) * ticks);
  return (
    <View style={{ flexDirection: 'row', gap: 2, height }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }}>
      {Array.from({ length: ticks }).map((_, i) => (
        <View key={i} style={{ flex: 1, borderRadius: 2, backgroundColor: i < on ? C.gold : '#E3E3E3' }} />
      ))}
    </View>
  );
}
