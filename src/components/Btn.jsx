import React, { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { C } from '../theme/index';

export function Btn({ label, onPress, variant = 'primary', icon, disabled, small, style }) {
  const [busy, setBusy] = useState(false);
  const lockRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => () => { mountedRef.current = false; }, []);

  const handlePress = async (event) => {
    if (disabled || lockRef.current || typeof onPress !== 'function') return;
    lockRef.current = true;
    setBusy(true);
    try {
      const result = onPress(event);
      if (result && typeof result.then === 'function') {
        await result;
      } else {
        await new Promise((resolve) => setTimeout(resolve, 350));
      }
    } finally {
      lockRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  };

  const isDisabled = Boolean(disabled || busy);
  const v = {
    primary: { bg: C.navy, fg: C.onNavy, bd: C.navy }, ghost: { bg: C.surface, fg: C.navy, bd: C.line2 },
    danger: { bg: 'transparent', fg: C.danger, bd: 'rgba(220,38,38,0.4)' }, soft: { bg: C.surface2, fg: C.text, bd: C.surface2 },
  }[variant];

  return (
    <Tap onPress={handlePress} label={label} disabled={isDisabled} hitSlop={0}
      style={[{ height: small ? 40 : 54, borderRadius: small ? 14 : 20, backgroundColor: v.bg, borderWidth: 1, borderColor: v.bd, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: small ? 14 : 20, opacity: isDisabled ? 0.55 : 1 }, style]}>
      {icon ? <Icon name={icon} size={small ? 15 : 17} color={v.fg} /> : null}
      <Text style={{ color: v.fg, fontWeight: '700', fontSize: small ? 13 : 15 }}>{label}</Text>
    </Tap>
  );
}
