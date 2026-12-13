import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { C, s } from '../theme/index';

export function TabBar({ tabs, active, onChange }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.tabbar, { bottom: Math.max(insets.bottom, 10) + 4 }]}>
      {tabs.map((t) => {
        const on = t.k === active;
        return (
          <Tap key={t.k} onPress={() => onChange(t.k)} label={t.l} role="tab" state={{ selected: on }} hitSlop={0}
            style={[{ width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' }, on && { backgroundColor: 'rgba(245,166,35,0.16)', borderColor: C.gold }]}>
            <Icon name={t.i} size={20} color={on ? C.gold : 'rgba(255,255,255,0.65)'} />
          </Tap>
        );
      })}
    </View>
  );
}
