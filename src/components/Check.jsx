import React from 'react';
import { View, Text } from 'react-native';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { C, s } from '../theme/index';

export function Check({ on, onChange, label, disabled }) {
  return (
    <Tap onPress={() => onChange(!on)} role="checkbox" label={label} disabled={disabled} state={{ checked: on }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={[s.box, on && { backgroundColor: C.navy, borderColor: C.navy }]}>{on ? <Icon name="check" size={13} color={C.onNavy} /> : null}</View>
      {label ? <Text style={{ color: C.text, fontSize: 13 }}>{label}</Text> : null}
    </Tap>
  );
}
