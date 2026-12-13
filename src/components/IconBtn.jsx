import React from 'react';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { C } from '../theme/index';

export function IconBtn({ icon, onPress, label, primary }) {
  return (
    <Tap onPress={onPress} label={label} hitSlop={0} style={{ width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: primary ? C.navy : C.surface, borderWidth: 1, borderColor: primary ? C.navy : C.line }}>
      <Icon name={icon} size={18} color={primary ? C.onNavy : C.text} />
    </Tap>
  );
}
