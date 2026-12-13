import React from 'react';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { C } from '../theme/index';

export function Fab({ onPress, label, text = 'Add', icon = 'plus', aboveTabs = true }) {
  const insets = useSafeAreaInsets();
  const bottom = aboveTabs ? Math.max(insets.bottom, 10) + 84 : insets.bottom + 24;
  return (
    <Tap
      onPress={onPress}
      label={label || text}
      hitSlop={0}
      style={{
        position: 'absolute',
        right: 20,
        bottom,
        height: 54,
        minWidth: text ? undefined : 54,
        paddingHorizontal: text ? 20 : 0,
        borderRadius: 18,
        backgroundColor: '#DCE8FA',
        borderWidth: 1,
        borderColor: '#C3D7F7',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        shadowColor: C.navyDeep,
        shadowOpacity: 0.16,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 5 },
        elevation: 6,
      }}
    >
      <Icon name={icon} size={20} color={C.navy} />
      {text ? <Text style={{ color: C.navy, fontSize: 15, fontWeight: '700' }}>{text}</Text> : null}
    </Tap>
  );
}
